import {
  AbsoluteFill,
  Easing,
  Img,
  getStaticFiles,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { z } from "zod";

export const circleRowPanSchema = z.object({
  folder: z.string(),
  imageSize: z.number(),
  overlap: z.number(),
  liftPx: z.number(),
  staggerFrames: z.number(),
  enterDurationFrames: z.number(),
  springDamping: z.number(),
  springStiffness: z.number(),
  springMass: z.number(),
  springOvershootClamping: z.boolean(),
  cameraTriggerPercent: z.number(),
  sidePadding: z.number(),
  background: z.string(),
});

export type CircleRowPanProps = z.infer<typeof circleRowPanSchema>;

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|avif|svg)$/i;

export const CircleRowPan: React.FC<CircleRowPanProps> = ({
  folder,
  imageSize,
  overlap,
  liftPx,
  staggerFrames,
  enterDurationFrames,
  springDamping,
  springStiffness,
  springMass,
  springOvershootClamping,
  cameraTriggerPercent,
  sidePadding,
  background,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const normalizedFolder = folder.replace(/^\/+|\/+$/g, "");
  const folderLower = normalizedFolder.toLowerCase();

  const circleFiles = getStaticFiles()
    .map((file) => {
      const normalized = decodeURIComponent(file.src)
        .split(/[?#]/)[0]
        .replace(/^\/+/, "")
        .replace(/^public\//i, "");
      const sortKey = normalized.split("/").pop() ?? normalized;
      return { url: file.src, normalized, sortKey };
    })
    .filter((file) => {
      const lower = file.normalized.toLowerCase();
      const inFolder =
        lower.startsWith(`${folderLower}/`) ||
        lower.startsWith(`public/${folderLower}/`) ||
        lower.includes(`/${folderLower}/`);
      return inFolder && IMAGE_EXT_REGEX.test(lower);
    })
    .sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey, undefined, { numeric: true, sensitivity: "base" }),
    );

  if (circleFiles.length === 0) {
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
        {`No images found in public/${normalizedFolder}.\nAdd square circle images there.`}
      </AbsoluteFill>
    );
  }

  const spacing = imageSize + overlap;
  const rowWidth = imageSize + spacing * Math.max(0, circleFiles.length - 1);
  const maxPan = Math.max(0, rowWidth + sidePadding * 2 - width);
  const revealEndFrame = (circleFiles.length - 1) * staggerFrames + enterDurationFrames;
  const followProgress = interpolate(frame, [0, revealEndFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const cameraX = maxPan * followProgress;

  return (
    <AbsoluteFill
      style={{
        background,
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-start",
          transform: `translateX(${-cameraX}px)`,
          paddingLeft: sidePadding,
          paddingRight: sidePadding,
        }}
      >
        {circleFiles.map((file, index) => {
          const circleCenterX = sidePadding + spacing * index + imageSize / 2;
          const triggerX = width * (1 - cameraTriggerPercent);
          const triggerCameraX = circleCenterX - triggerX;
          const thresholdProgress =
            maxPan > 0 ? Math.min(Math.max(triggerCameraX / maxPan, 0), 1) : 0;
          const cameraProgress = maxPan > 0 ? cameraX / maxPan : followProgress;
          const cameraAlignedFrame = (cameraProgress - thresholdProgress) * revealEndFrame;
          const localFrame =
            maxPan > 0 ? cameraAlignedFrame : frame - index * staggerFrames;

          const progress = spring({
            frame: localFrame,
            fps,
            durationInFrames: enterDurationFrames,
            config: {
              damping: springDamping,
              stiffness: springStiffness,
              mass: springMass,
              overshootClamping: springOvershootClamping,
            },
          });

          const y = interpolate(progress, [0, 1], [liftPx, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "extend",
          });
          const opacity = interpolate(localFrame, [0, enterDurationFrames * 0.8], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: Easing.out(Easing.cubic),
          });
          const scale = interpolate(progress, [0, 0.85, 1], [0.93, 1.02, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "extend",
          });

          return (
            <AbsoluteFill
              key={file.url}
              style={{
                width: imageSize,
                height: imageSize,
                top: (height - imageSize) / 2,
                left: sidePadding + spacing * index,
                opacity,
                transform: `translateY(${y}px) scale(${scale})`,
              }}
            >
              <Img
                src={file.url}
                style={{
                  width: imageSize,
                  height: imageSize,
                  objectFit: "cover",
                }}
              />
            </AbsoluteFill>
          );
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
