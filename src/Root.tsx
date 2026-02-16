import "./index.css";
import { Composition } from "remotion";
import { CircleRowPan, circleRowPanSchema } from "./CircleRowPan";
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
        schema={circleRowPanSchema}
        defaultProps={{
          folder: "Circles",
          backgroundFolder: "background",
          backgroundImage: "__none__",
          imageSize: 420,
          overlap: -120,
          liftPx: 140,
          staggerFrames: 10,
          enterDurationFrames: 60,
          springDamping: 10,
          springStiffness: 70,
          springMass: 3,
          springOvershootClamping: false,
          cameraTriggerPercentStart: 1,
          cameraTriggerPercent: 0.1,
          cameraTriggerRampSeconds: 6,
          endingCameraTriggerPercentStart: 0.1,
          endingCameraTriggerPercent: -1,
          endingCameraTriggerRampSeconds: 4,
          showTriggerDebug: false,
          cameraEasingIntensity: 1,
          rowOffsetX: 1063,
          motionBlurEnabled: true,
          motionBlurShutterAngle: 150,
          motionBlurSamples: 7,
          sidePadding: 320,
          background: "#ffffff ",
        }}
      />
    </>
  );
};
