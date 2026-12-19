import { graphResultFileLine } from "@agentrouter/shared/graphResultReferences";
import ReadOnlySourcePreview from "../files/ReadOnlySourcePreview";
import { useFileLineReveal } from "../files/useFileLineReveal";

export default function GraphResultSourcePreview({
  path,
  sha,
  text,
  line,
}: {
  path: string;
  sha: string;
  text: string;
  line: number;
}) {
  const targetLine = graphResultFileLine(text, line);
  const id = `${sha}:${path}`;
  const reveal = useFileLineReveal(id, targetLine, line);
  return (
    <>
      <p className="shrink-0 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        {targetLine === null ? `固定版本中没有第 ${line} 行。` : `第 ${line} 行`} ·{" "}
        {sha.slice(0, 12)}
      </p>
      <ReadOnlySourcePreview name={path} text={text} cacheKey={id} onPostRender={reveal} />
    </>
  );
}
