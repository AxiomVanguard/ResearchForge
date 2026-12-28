# Read-only snapshot for selected substantive DOCX package XML and media.
param([Parameter(Mandatory=$true)][string]$Document)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$source = (Resolve-Path -LiteralPath $Document).Path
if ([IO.Path]::GetExtension($source) -ine '.docx') { throw 'Expected a DOCX file' }
$zip = [IO.Compression.ZipFile]::OpenRead($source)
$items = [System.Collections.Generic.List[object]]::new()
function ReadXml($entry) {
    $settings = [Xml.XmlReaderSettings]::new()
    $settings.DtdProcessing = [Xml.DtdProcessing]::Prohibit
    $settings.XmlResolver = $null
    $stream = $entry.Open()
    try {
        $reader = [Xml.XmlReader]::Create($stream, $settings)
        try { $xml = [Xml.XmlDocument]::new(); $xml.XmlResolver = $null; $xml.Load($reader); return ,$xml }
        finally { $reader.Dispose() }
    } finally { $stream.Dispose() }
}
try {
    if (-not $zip.GetEntry('word/document.xml')) { throw 'Missing word/document.xml' }
    foreach ($entry in ($zip.Entries | Sort-Object FullName)) {
        $name = $entry.FullName
        if ($name -match '^word/(media|embeddings)/[^/]+$') {
            $stream = $entry.Open()
            $sha = [Security.Cryptography.SHA256]::Create()
            try { $hash = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant() }
            finally { $sha.Dispose(); $stream.Dispose() }
            $items.Add([ordered]@{id=$name;kind='embedded-bytes';value=$hash})
        } elseif ($name -match '^word/(_rels/[^/]+\.rels)$') {
            $xml = ReadXml $entry
            foreach ($rel in $xml.DocumentElement.ChildNodes) {
                if ($rel.LocalName -ne 'Relationship') { continue }
                $type = $rel.GetAttribute('Type')
                if ($type -match '/(hyperlink|image|oleObject|package|chart|comments|footnotes|endnotes)$') {
                    $id = $rel.GetAttribute('Id')
                    $items.Add([ordered]@{id="$name#$id";kind='relationship';value=[ordered]@{type=$type;target=$rel.GetAttribute('Target');mode=$rel.GetAttribute('TargetMode')}})
                }
            }
        } elseif ($name -match '^word/(document|header[0-9]+|footer[0-9]+|footnotes|endnotes|comments|commentsExtended|commentsIds)\.xml$') {
            $xml = ReadXml $entry
            $ns = [Xml.XmlNamespaceManager]::new($xml.NameTable)
            $ns.AddNamespace('w','http://schemas.openxmlformats.org/wordprocessingml/2006/main')
            $ns.AddNamespace('m','http://schemas.openxmlformats.org/officeDocument/2006/math')
            $ns.AddNamespace('r','http://schemas.openxmlformats.org/officeDocument/2006/relationships')
            if ($name -match 'comments(Extended|Ids)\.xml$') {
                # Preserve modern comment status/IDs and metadata, independent of run styling.
                $items.Add([ordered]@{id=$name;kind='comment-metadata';value=$xml.DocumentElement.OuterXml})
                continue
            }
            $ordinal=0
            foreach ($p in $xml.SelectNodes('//w:p',$ns)) {
                $ordinal++
                $tokens = [System.Collections.Generic.List[object]]::new()
                $text = [Text.StringBuilder]::new()
                foreach ($n in $p.SelectNodes('.//w:t | .//w:delText | .//w:instrText | .//w:tab | .//w:br | .//w:commentRangeStart | .//w:commentRangeEnd | .//w:commentReference | .//w:fldChar | .//w:footnoteReference | .//w:endnoteReference | .//w:hyperlink | .//w:drawing | .//w:object | .//w:ins | .//w:del | .//m:oMath',$ns)) {
                    if ($n.LocalName -eq 't') { [void]$text.Append($n.InnerText); continue }
                    if ($text.Length -gt 0) { $tokens.Add([ordered]@{type='text';value=$text.ToString()}); [void]$text.Clear() }
                    $attrs=[ordered]@{}
                    foreach ($attr in $n.Attributes) {
                        if ($attr.Prefix -ne 'xmlns' -and $attr.LocalName -notmatch '^rsid') { $attrs[$attr.Name]=$attr.Value }
                    }
                    $val = $null
                    if ($n.LocalName -in @('oMath','drawing','object')) { $val=$n.OuterXml }
                    elseif ($n.LocalName -in @('delText','instrText')) { $val=$n.InnerText }
                    $tokens.Add([ordered]@{type=$n.LocalName;attributes=$attrs;value=$val})
                }
                if ($text.Length -gt 0) { $tokens.Add([ordered]@{type='text';value=$text.ToString()}) }
                $container = $p.SelectSingleNode('ancestor::w:comment[1] | ancestor::w:footnote[1] | ancestor::w:endnote[1]',$ns)
                $containerId = if ($container) { $container.GetAttribute('id','http://schemas.openxmlformats.org/wordprocessingml/2006/main') } else { '' }
                $items.Add([ordered]@{id="$name#p$ordinal";kind='paragraph';value=[ordered]@{container=$containerId;tokens=@($tokens.ToArray())}})
            }
            $i=0
            foreach ($comment in $xml.SelectNodes('//w:comment',$ns)) {
                $i++
                $attrs=[ordered]@{}
                foreach ($attr in $comment.Attributes) { if($attr.Prefix -ne 'xmlns'){$attrs[$attr.Name]=$attr.Value} }
                $items.Add([ordered]@{id="$name#comment$i";kind='comment';value=$attrs})
            }
        }
    }
    ConvertTo-Json -InputObject @($items.ToArray()) -Depth 40
} finally { $zip.Dispose() }
