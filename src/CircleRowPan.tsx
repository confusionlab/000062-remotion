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
import { CameraMotionBlur } from "@remotion/motion-blur";
import { z } from "zod";

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|avif|svg)$/i;
const BACKGROUND_NONE = "__none__";
const DEFAULT_BACKGROUND_FOLDER = "background";

type CircleFile = {
  url: string;
  normalized: string;
  sortKey: string;
};

const normalizeStaticPath = (src: string) =>
  decodeURIComponent(src)
    .split(/[?#]/)[0]
    .replace(/^\/+/, "")
    .replace(/^public\//i, "");

const getImageFilesInFolder = (folder: string): CircleFile[] => {
  const normalizedFolder = folder.replace(/^\/+|\/+$/g, "");
  const folderLower = normalizedFolder.toLowerCase();

  return getStaticFiles()
    .map((file) => {
      const normalized = normalizeStaticPath(file.src);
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
};

const getBackgroundImageOptions = (): [string, ...string[]] => {
  try {
    const options = Array.from(
      new Set(getImageFilesInFolder(DEFAULT_BACKGROUND_FOLDER).map((file) => file.sortKey)),
    );
    return [BACKGROUND_NONE, ...options];
  } catch {
    return [BACKGROUND_NONE];
  }
};

const backgroundImageOptions = getBackgroundImageOptions();

export const circleRowPanSchema = z.object({
  folder: z.string(),
  backgroundFolder: z.string(),
  backgroundImage: z.enum(backgroundImageOptions),
  imageSize: z.number(),
  overlap: z.number(),
  liftPx: z.number(),
  staggerFrames: z.number(),
  enterDurationFrames: z.number(),
  springDamping: z.number(),
  springStiffness: z.number(),
  springMass: z.number(),
  springOvershootClamping: z.boolean(),
  cameraTriggerPercentStart: z.number(),
  cameraTriggerPercent: z.number(),
  cameraTriggerRampSeconds: z.number(),
  endingCameraTriggerPercentStart: z.number(),
  endingCameraTriggerPercent: z.number(),
  endingCameraTriggerRampSeconds: z.number(),
  showTriggerDebug: z.boolean(),
  cameraEasingIntensity: z.number(),
  rowOffsetX: z.number(),
  motionBlurEnabled: z.boolean(),
  motionBlurShutterAngle: z.number(),
  motionBlurSamples: z.number().min(1).max(10),
  sidePadding: z.number(),
  background: z.string(),
});

export type CircleRowPanProps = z.infer<typeof circleRowPanSchema>;

type CircleRowPanLayerProps = {
  circleFiles: CircleFile[];
} & Omit<
  CircleRowPanProps,
  | "folder"
  | "backgroundFolder"
  | "backgroundImage"
  | "motionBlurEnabled"
  | "motionBlurShutterAngle"
  | "motionBlurSamples"
  | "background"
>;

const CircleRowPanLayer: React.FC<CircleRowPanLayerProps> = ({
  circleFiles,
  imageSize,
  overlap,
  liftPx,
  staggerFrames,
  enterDurationFrames,
  springDamping,
  springStiffness,
  springMass,
  springOvershootClamping,
  cameraTriggerPercentStart,
  cameraTriggerPercent,
  cameraTriggerRampSeconds,
  endingCameraTriggerPercentStart,
  endingCameraTriggerPercent,
  endingCameraTriggerRampSeconds,
  showTriggerDebug,
  cameraEasingIntensity,
  rowOffsetX,
  sidePadding,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();

  const spacing = imageSize + overlap;
  const rowWidth = imageSize + spacing * Math.max(0, circleFiles.length - 1);
  const basePan = Math.max(0, rowWidth + sidePadding * 2 - width);
  const maxPan = Math.max(0, basePan + rowOffsetX);
  const revealEndFrame = (circleFiles.length - 1) * staggerFrames + enterDurationFrames;

  const linearProgress = interpolate(frame, [0, revealEndFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const easedProgress = interpolate(frame, [0, revealEndFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const normalizedEaseIntensity = Math.min(Math.max(cameraEasingIntensity, 0), 1);
  const followProgress =
    linearProgress + (easedProgress - linearProgress) * normalizedEaseIntensity;
  const cameraX = maxPan * followProgress;

  const triggerRampFrames = Math.max(1, cameraTriggerRampSeconds * fps);
  const preRevealCameraTriggerPercent = interpolate(
    frame,
    [0, triggerRampFrames],
    [cameraTriggerPercentStart, cameraTriggerPercent],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const endingRampFrames = Math.max(1, endingCameraTriggerRampSeconds * fps);
  const endingRampStartFrame = Math.max(0, durationInFrames - endingRampFrames);
  const postRevealCameraTriggerPercent = interpolate(
    frame,
    [endingRampStartFrame, durationInFrames],
    [endingCameraTriggerPercentStart, endingCameraTriggerPercent],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.inOut(Easing.cubic),
    },
  );
  const animatedCameraTriggerPercent =
    frame < endingRampStartFrame ? preRevealCameraTriggerPercent : postRevealCameraTriggerPercent;
  const triggerX = width * (1 - animatedCameraTriggerPercent);

  return (
    <>
      <AbsoluteFill
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "flex-start",
          transform: `translateX(${-cameraX + rowOffsetX}px)`,
          paddingLeft: sidePadding,
          paddingRight: sidePadding,
        }}
      >
        {circleFiles.map((file, index) => {
          const circleCenterX = sidePadding + rowOffsetX + spacing * index + imageSize / 2;
        const triggerCameraX = circleCenterX - triggerX;
        const thresholdProgress =
          maxPan > 0 ? Math.min(Math.max(triggerCameraX / maxPan, 0), 1) : 0;
        const cameraProgress = maxPan > 0 ? cameraX / maxPan : followProgress;
        const cameraAlignedFrame = (cameraProgress - thresholdProgress) * revealEndFrame;
        const localFrame = maxPan > 0 ? cameraAlignedFrame : frame - index * staggerFrames;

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
      {showTriggerDebug ?
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <AbsoluteFill
            style={{
              left: triggerX,
              width: 2,
              backgroundColor: "#ff0033",
              opacity: 0.9,
            }}
          />
        </AbsoluteFill>
      : null}
    </>
  );
};

export const CircleRowPan: React.FC<CircleRowPanProps> = ({
  folder,
  backgroundFolder,
  backgroundImage,
  imageSize,
  overlap,
  liftPx,
  staggerFrames,
  enterDurationFrames,
  springDamping,
  springStiffness,
  springMass,
  springOvershootClamping,
  cameraTriggerPercentStart,
  cameraTriggerPercent,
  cameraTriggerRampSeconds,
  endingCameraTriggerPercentStart,
  endingCameraTriggerPercent,
  endingCameraTriggerRampSeconds,
  showTriggerDebug,
  cameraEasingIntensity,
  rowOffsetX,
  motionBlurEnabled,
  motionBlurShutterAngle,
  motionBlurSamples,
  sidePadding,
  background,
}) => {
  const circleFiles = getImageFilesInFolder(folder);
  const backgroundFiles = getImageFilesInFolder(backgroundFolder);
  const selectedBackgroundFile =
    backgroundImage === BACKGROUND_NONE ?
      null
    : backgroundFiles.find((file) => file.sortKey === backgroundImage) ?? null;
  const normalizedFolder = folder.replace(/^\/+|\/+$/g, "");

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

  const layer = (
    <CircleRowPanLayer
      circleFiles={circleFiles}
      imageSize={imageSize}
      overlap={overlap}
      liftPx={liftPx}
      staggerFrames={staggerFrames}
      enterDurationFrames={enterDurationFrames}
      springDamping={springDamping}
      springStiffness={springStiffness}
      springMass={springMass}
      springOvershootClamping={springOvershootClamping}
      cameraTriggerPercentStart={cameraTriggerPercentStart}
      cameraTriggerPercent={cameraTriggerPercent}
      cameraTriggerRampSeconds={cameraTriggerRampSeconds}
      endingCameraTriggerPercentStart={endingCameraTriggerPercentStart}
      endingCameraTriggerPercent={endingCameraTriggerPercent}
      endingCameraTriggerRampSeconds={endingCameraTriggerRampSeconds}
      showTriggerDebug={showTriggerDebug}
      cameraEasingIntensity={cameraEasingIntensity}
      rowOffsetX={rowOffsetX}
      sidePadding={sidePadding}
    />
  );

  return (
    <AbsoluteFill
      style={{
        background,
        justifyContent: "center",
        overflow: "hidden",
      }}
    >
      {selectedBackgroundFile ?
        <AbsoluteFill>
          <Img
            src={selectedBackgroundFile.url}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </AbsoluteFill>
      : null}
      {motionBlurEnabled ?
        <CameraMotionBlur
          shutterAngle={Math.min(360, Math.max(0, motionBlurShutterAngle))}
          samples={Math.max(1, Math.min(10, Math.round(motionBlurSamples)))}
        >
          {layer}
        </CameraMotionBlur>
      : layer}
    </AbsoluteFill>
  );
};
