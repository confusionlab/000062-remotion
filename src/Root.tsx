import "./index.css";
import { Composition } from "remotion";
import { MyComposition, type MyCompositionProps } from "./Composition";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="MyComp"
        component={MyComposition}
        durationInFrames={60}
        fps={30}
        width={1280}
        height={720}
        defaultProps={
          {
            title: "Programmatic Motion",
            accentColor: "#22d3ee",
          } satisfies MyCompositionProps
        }
      />
    </>
  );
};
