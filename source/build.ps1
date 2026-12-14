# Windows PowerShell 5.1 or PowerShell 7. The builder reads only local files.
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$utf8 = [System.Text.UTF8Encoding]::new($false)
function Read-SourceFile([string] $Name) {
    [IO.File]::ReadAllText((Join-Path $PSScriptRoot $Name), $utf8)
}

# A length prefix compares runs of digits by numeric magnitude without an integer limit.
function Get-NaturalKey([string] $Name) {
    [regex]::Replace($Name, '[0-9]+', {
        param($match)
        $number = $match.Value.TrimStart('0')
        return '0' + $number.Length.ToString('D4') + $number
    })
}

$words = @{}
$section = ''
foreach ($line in [IO.File]::ReadAllLines((Join-Path $root 'Letter.txt'), $utf8)) {
    if ($line.Trim() -match '^\[([^\]]+)\]$') {
        $section = $Matches[1]
        $words[$section] = @()
    } elseif ($line.Trim() -and $section) {
        $words[$section] += $line.Trim()
    }
}
foreach ($key in 'Greeting', 'Bouquet', 'Final note', 'Compliments') {
    if (!$words[$key]) { throw "Please fill in [$key] in Letter.txt before rebuilding." }
}
$letter = @{
    greeting = $words['Greeting'] -join ' '
    recipient = $words['To'] -join ' '
    sender = $words['From'] -join ' '
    bouquet = $words['Bouquet'] -join ' '
    note = $words['Final note'] -join ' '
    compliments = @($words['Compliments'])
}
$json = (ConvertTo-Json -InputObject $letter -Compress).Replace('<', '\u003c')
$types = @{ '.jpg'='jpeg'; '.jpeg'='jpeg'; '.jfif'='jpeg'; '.png'='png'; '.webp'='webp' }
$folder = Join-Path $root 'photos'
[void][IO.Directory]::CreateDirectory($folder)
$photos = @(Get-ChildItem -Force -LiteralPath $folder -File |
    Where-Object { $types.ContainsKey($_.Extension) } |
    Sort-Object @{Expression={Get-NaturalKey $_.Name}}, Name)
Write-Host ("Making your bouquet with {0} photo(s)..." -f $photos.Count)

$html = (Read-SourceFile 'page.html').Replace('/* STYLE */', (Read-SourceFile 'style.css'))
$html = $html.Replace('<!-- PAINT -->', (Read-SourceFile 'paint.svg'))
$html = $html.Replace('<!-- FLOWERS -->', (Read-SourceFile 'bouquet.svg'))
$html = $html.Replace('/* SCRIPT */', ((Read-SourceFile 'botany.js') + [Environment]::NewLine + (Read-SourceFile 'surprise.js')))
$html = $html.Replace('__HAND__', [Convert]::ToBase64String([IO.File]::ReadAllBytes((Join-Path $PSScriptRoot 'fonts\hand.woff2'))))
$html = $html.Replace('/* LICENSE */', ('/*' + (Read-SourceFile 'fonts\LICENSE.txt') + '*/'))
$parts = $html -split '<!-- PHOTOS -->'
if ($parts.Count -ne 2) { throw 'The photo placeholder is missing from page.html.' }

# Stream one image at a time and keep the last good letter if a file can't be read.
$output = Join-Path $root 'index.html'
$temp = Join-Path $root ([IO.Path]::GetRandomFileName())
try {
    $writer = [IO.StreamWriter]::new($temp, $false, $utf8)
    try {
        $writer.Write($parts[0].Replace('__WORDS__', $json))
        $comma = ''
        foreach ($file in $photos) {
            $writer.Write($comma + '"data:image/' + $types[$file.Extension] + ';base64,')
            $writer.Write([Convert]::ToBase64String([IO.File]::ReadAllBytes($file.FullName)))
            $writer.Write('"')
            $comma = ','
        }
        $writer.Write($parts[1])
    } finally { $writer.Dispose() }
    if ([IO.File]::Exists($output)) {
        [IO.File]::Replace($temp, $output, [System.Management.Automation.Language.NullString]::Value)
    } else {
        [IO.File]::Move($temp, $output)
    }
} finally {
    if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
}

