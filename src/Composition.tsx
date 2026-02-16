import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

export type MyCompositionProps = {
  title: string;
  accentColor: string;
};

export const MyComposition: React.FC<MyCompositionProps> = ({
  title,
  accentColor,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entrance = spring({
    frame,
    fps,
    config: { damping: 200 },
    durationInFrames: 24,
  });

  const x = interpolate(entrance, [0, 1], [-500, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const rotate = interpolate(frame, [0, 3 * fps], [-8, 8], {
    easing: Easing.inOut(Easing.sin),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const glow = interpolate(frame, [0, 1.5 * fps, 3 * fps], [0.5, 1, 0.5], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        background:
          "radial-gradient(circle at 20% 10%, #1f2937 0%, #0b1020 50%, #05070f 100%)",
      }}
    >
      <div
        style={{
          transform: `translateX(${x}px) rotate(${rotate}deg)`,
          borderRadius: 24,
          border: `4px solid ${accentColor}`,
          color: "white",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif",
          fontSize: 86,
          fontWeight: 700,
          padding: "42px 68px",
          letterSpacing: 1,
          boxShadow: `0 0 ${40 * glow}px ${accentColor}66`,
        }}
      >
        {title}
      </div>
    </AbsoluteFill>
  );
};
