declare module 'rollup-plugin-visualizer' {
  interface VisualizerOptions {
    filename?: string;
    gzipSize?: boolean;
    brotliSize?: boolean;
    open?: boolean;
    [key: string]: unknown;
  }
  function visualizer(opts?: VisualizerOptions): any;
  export default visualizer;
}
