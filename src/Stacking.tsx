import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";
import {
  BackgroundLayer,
  backgroundControlsSchema,
  getImageFilesInFolder,
  resolveBackgroundImageUrl,
} from "./background";

const getDropFrames = ({
  fps,
  durationInFrames,
  startIntervalSeconds,
  minIntervalSeconds,
  acceleration,
}: {
  fps: number;
  durationInFrames: number;
  startIntervalSeconds: number;
  minIntervalSeconds: number;
  acceleration: number;
}) => {
  const drops: number[] = [];
  let currentFrame = 0;
  let intervalFrames = Math.max(1, startIntervalSeconds * fps);
  const minIntervalFrames = Math.max(1, minIntervalSeconds * fps);
  const normalizedAcceleration = Math.min(Math.max(acceleration, 1.01), 2.5);

  while (currentFrame <= durationInFrames) {
    drops.push(currentFrame);
    const nextInterval = Math.max(minIntervalFrames, intervalFrames / normalizedAcceleration);
    currentFrame += Math.round(nextInterval);
    intervalFrames = nextInterval;
  }

  return drops;
};

export const stackingSchema = backgroundControlsSchema.extend({
  folder: z.string(),
  imageSize: z.number(),
  startIntervalSeconds: z.number(),
  minIntervalSeconds: z.number(),
  acceleration: z.number(),
  offsetX: z.number(),
  offsetY: z.number(),
  maxRotationDeg: z.number(),
  enterDurationFrames: z.number(),
  springDamping: z.number(),
  springStiffness: z.number(),
  springMass: z.number(),
  stackScaleJitter: z.number(),
  opacity: z.number(),
});

export type StackingProps = z.infer<typeof stackingSchema>;

export const Stacking: React.FC<StackingProps> = ({
  folder,
  backgroundFolder,
  backgroundImage,
  backgroundMovesWithCamera,
  background,
  imageSize,
  startIntervalSeconds,
  minIntervalSeconds,
  acceleration,
  offsetX,
  offsetY,
  maxRotationDeg,
  enterDurationFrames,
  springDamping,
  springStiffness,
  springMass,
  stackScaleJitter,
  opacity,
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const files = getImageFilesInFolder(folder);
  const backgroundImageUrl = resolveBackgroundImageUrl(backgroundFolder, backgroundImage);
  const normalizedFolder = folder.replace(/^\/+|\/+$/g, "");

  if (files.length === 0) {
    return (
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          color: "white",
          background,
          fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          fontSize: 34,
          textAlign: "center",
          padding: 40,
        }}
      >
        {`No images found in public/${normalizedFolder}.\nAdd stacking images there.`}
      </AbsoluteFill>
    );
  }

  const dropFrames = getDropFrames({
    fps,
    durationInFrames,
    startIntervalSeconds,
    minIntervalSeconds,
    acceleration,
  });

  const visibleCount = dropFrames.filter((dropFrame) => dropFrame <= frame).length;

  return (
    <AbsoluteFill
      style={{
        overflow: "hidden",
      }}
    >
      <BackgroundLayer
        background={background}
        backgroundImageUrl={backgroundImageUrl}
        backgroundMovesWithCamera={backgroundMovesWithCamera}
      />
      {Array.from({ length: visibleCount }, (_, index) => {
        const img = files[index % files.length];
        const appearFrame = dropFrames[index] ?? 0;
        const localFrame = frame - appearFrame;

        const x = interpolate(random(`stack-x-${index}`), [0, 1], [-offsetX, offsetX]);
        const y = interpolate(random(`stack-y-${index}`), [0, 1], [-offsetY, offsetY]);
        const rotate = interpolate(random(`stack-r-${index}`), [0, 1], [-maxRotationDeg, maxRotationDeg]);
        const targetScale = 1 + interpolate(random(`stack-s-${index}`), [0, 1], [-stackScaleJitter, stackScaleJitter]);

        const progress = spring({
          frame: localFrame,
          fps,
          durationInFrames: enterDurationFrames,
          config: {
            damping: springDamping,
            stiffness: springStiffness,
            mass: springMass,
          },
        });

        const clampedOpacity = Math.max(0, Math.min(1, opacity));
        const introOpacity = interpolate(progress, [0, 1], [0, clampedOpacity], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });

        const introScale = interpolate(progress, [0, 1], [0.92, targetScale], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });

        return (
          <AbsoluteFill
            key={`stack-piece-${index}`}
            style={{
              justifyContent: "center",
              alignItems: "center",
              pointerEvents: "none",
            }}
          >
            <Img
              src={img.url}
              style={{
                width: imageSize,
                height: imageSize,
                objectFit: "contain",
                opacity: introOpacity,
                transform: `translate(${x}px, ${y}px) rotate(${rotate}deg) scale(${introScale})`,
              }}
            />
          </AbsoluteFill>
        );
      })}

      <AbsoluteFill
        style={{
          pointerEvents: "none",
          justifyContent: "flex-end",
          alignItems: "flex-end",
          padding: 16,
          color: "rgba(255,255,255,0.65)",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          fontSize: 16,
        }}
      >
        {`${visibleCount} stacked`}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
