import "@xyflow/react/dist/style.css";

import { PipelineVisualization } from "@/components/pipeline-visualization";
import { samplePipeline } from "@/data/sample-pipeline";

function App() {
  return (
    <div className="w-full h-screen flex flex-col">
      <div className="flex-1">
        <PipelineVisualization pipeline={samplePipeline} />
      </div>
    </div>
  );
}

export default App;
