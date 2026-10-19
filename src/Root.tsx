import "./index.css";
import { Composition } from "remotion";
import { CircleRowPan, circleRowPanSchema } from "./CircleRowPan";
import { MyComposition, type MyCompositionProps } from "./Composition";
import { Stacking, stackingSchema } from "./Stacking";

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
          backgroundImage: "paper-texture-seamless.jpeg" as const,
          backgroundMovesWithCamera: true,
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
          cameraEasingIntensity: 3,
          rowOffsetX: 1063,
          motionBlurEnabled: true,
          motionBlurShutterAngle: 100,
          motionBlurSamples: 9,
          sidePadding: 320,
          background: "#ffffff ",
        }}
      />
      <Composition
        id="Stacking"
        component={Stacking}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
        schema={stackingSchema}
        defaultProps={{
          folder: "stacking",
          backgroundFolder: "background",
          backgroundImage: "paper-texture-seamless.jpeg" as const,
          backgroundMovesWithCamera: false,
          background: "#101010",
          imageSize: 792,
          startIntervalSeconds: 1,
          minIntervalSeconds: 0.2,
          acceleration: 1.12,
          offsetX: 27,
          offsetY: 26,
          maxRotationDeg: 8,
          enterDurationFrames: 1,
          springDamping: 12,
          springStiffness: 130,
          springMass: 0.7,
          stackScaleJitter: 0.1,
          opacity: 1,
        }}
      />
    </>
  );
};
