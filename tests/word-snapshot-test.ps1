$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Join-Path ([IO.Path]::GetTempPath()) ('research-word-test-'+[guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $root | Out-Null
$script = Join-Path (Split-Path $PSScriptRoot -Parent) 'skills/research-revision/scripts/word-snapshot.ps1'
function MakeDoc([string]$file,[string]$number,[bool]$split,[bool]$comment) {
    $stream=[IO.File]::Create($file)
    $archive=$null
    try {
        $archive=[IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
        $runs=if($split){"<w:r><w:rPr><w:b/></w:rPr><w:t>Length: </w:t></w:r><w:r><w:t>$number mm</w:t></w:r>"}else{"<w:r><w:t>Length: $number mm</w:t></w:r>"}
        $marker=if($comment){'<w:commentRangeStart w:id="0"/>'}else{''}
        $doc='<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p>'+$marker+$runs+'</w:p></w:body></w:document>'
        $entry=$archive.CreateEntry('word/document.xml')
        $writer=[IO.StreamWriter]::new($entry.Open())
        try{$writer.Write($doc)}finally{$writer.Dispose()}
        if($comment){
            $entry=$archive.CreateEntry('word/comments.xml')
            $writer=[IO.StreamWriter]::new($entry.Open())
            try{$writer.Write('<w:comments xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:comment w:id="0" w:author="Synthetic"><w:p><w:r><w:t>Verify measurement</w:t></w:r></w:p></w:comment></w:comments>')}finally{$writer.Dispose()}
        }
    }finally{try{if($archive){$archive.Dispose()}}finally{$stream.Dispose()}}
}
try {
    $original=Join-Path $root 'original.docx'; $format=Join-Path $root 'format.docx'; $bad=Join-Path $root 'bad.docx'
    MakeDoc $original '20' $false $true
    MakeDoc $format '20' $true $true
    MakeDoc $bad '21' $true $false
    $a=& $script -Document $original
    $b=& $script -Document $format
    $c=& $script -Document $bad
    if (($a -join "`n") -cne ($b -join "`n")) { throw 'Format-only change altered snapshot' }
    if (($a -join "`n") -ceq ($c -join "`n")) { throw 'Protected change missed' }
    $recordsA = ConvertFrom-Json ($a -join "`n"); $recordsC = ConvertFrom-Json ($c -join "`n")
    if(-not ($recordsA | Where-Object kind -eq 'comment')){throw 'Comment missing from snapshot'}
    if($recordsC | Where-Object kind -eq 'comment'){throw 'Deleted comment still present'}
    $contract=Join-Path $root 'contract.json'
    $json=ConvertTo-Json -InputObject @{before=@($recordsA);after=@($recordsC);allowed=@()} -Depth 40
    [IO.File]::WriteAllText($contract,$json,[Text.UTF8Encoding]::new($false))
    $revision=Join-Path (Split-Path $PSScriptRoot -Parent) 'skills/research-revision/scripts/revision.js'
    $result=& node $revision $contract
    if($LASTEXITCODE -ne 1){throw 'Revision checker did not reject the altered DOCX'}
    $parsed=ConvertFrom-Json ($result -join "`n")
    if($parsed.violations.Count -lt 2){throw 'Expected text and comment violations'}
    Write-Output 'PASS synthetic DOCX format-only snapshot, numeric drift and comment deletion'
} finally {
    foreach($name in @('original.docx','format.docx','bad.docx','contract.json')){
        $p=Join-Path $root $name
        if(Test-Path -LiteralPath $p){Remove-Item -LiteralPath $p}
    }
    Remove-Item -LiteralPath $root
}

# The deliberately failing negative fixture returned 1; the test itself passed.
exit 0
