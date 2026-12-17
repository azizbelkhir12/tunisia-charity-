# Remplace les URL localhost par des chemins relatifs. A lancer depuis PFE-project.
Get-ChildItem frontend\src -Recurse -Include *.ts,*.html | ForEach-Object {
    $c = Get-Content $_.FullName -Raw -Encoding UTF8
    if ($c -match 'http://localhost:(5000|3000)') {
        $n = $c -replace 'http://localhost:(5000|3000)', ''
        [IO.File]::WriteAllText($_.FullName, $n)
        Write-Host "Modifie : $($_.FullName)"
    }
}
