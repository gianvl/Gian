import { architecture, layers } from "../lib/content";

// Order matters: the scene addresses these by index (sources, consumers, hub).
const nodes = [
  ...architecture.sources,
  ...architecture.consumers,
  architecture.hub,
];

/**
 * Callouts for the 3D stack's layers. The scene positions and fades these
 * every frame (see StackScene), so they carry no layout of their own.
 * Decorative: About holds the same content as a real list.
 */
export function StackLabels() {
  return (
    <>
      {/* Names under the nodes of the architecture diagram. */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[35]">
        {nodes.map((name, index) => (
          <p
            key={name}
            data-node-label={index}
            className="absolute top-0 left-0 font-mono text-[11px] whitespace-nowrap opacity-0 will-change-transform sm:text-[13px]"
          >
            {name}
          </p>
        ))}
      </div>
    <div
      data-stack-labels
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[35] opacity-0"
    >
      {layers.map((layer, index) => (
        <div
          key={layer.area}
          data-layer-label={index}
          className="absolute top-0 left-0 flex items-center gap-3 will-change-transform"
        >
          <span className="h-px w-5 bg-ink-soft sm:w-10" />
          <div className="relative">
            <p className="font-mono text-[13px] whitespace-nowrap">
              {layer.area}
            </p>
            <p
              data-layer-tools
              className="absolute top-full left-0 mt-1 w-[33vw] text-xs leading-snug text-ink-soft opacity-0 sm:w-72 sm:text-base"
            >
              {layer.tools.join(", ")}
            </p>
          </div>
        </div>
      ))}
    </div>
    </>
  );
}

export default StackLabels;
