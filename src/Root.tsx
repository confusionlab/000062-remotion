import "./index.css";
import { Composition } from "remotion";
import { CircleRowPan, type CircleRowPanProps } from "./CircleRowPan";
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

      <Composition
        id="CircleRowPan"
        component={CircleRowPan}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={
          {
            folder: "Circles",
            imageSize: 420,
            overlap: -120,
            liftPx: 140,
            staggerFrames: 10,
            enterDurationFrames: 26,
            springDamping: 16,
            springStiffness: 120,
            sidePadding: 320,
            background:
              "radial-gradient(circle at 20% 20%, #1a1f33 0%, #0b1020 52%, #04060c 100%)",
          } satisfies CircleRowPanProps
        }
      />
    </>
  );
};
