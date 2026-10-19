import { AbsoluteFill, Img, getStaticFiles, useVideoConfig } from "remotion";
import { z } from "zod";

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|avif|svg)$/i;

export const BACKGROUND_NONE = "__none__";
const DEFAULT_BACKGROUND_FOLDER = "background";

export type ImageFile = {
  url: string;
  normalized: string;
  sortKey: string;
};

const normalizeStaticPath = (src: string) =>
  decodeURIComponent(src)
    .split(/[?#]/)[0]
    .replace(/^\/+/, "")
    .replace(/^public\//i, "");

export const getImageFilesInFolder = (folder: string): ImageFile[] => {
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

export const backgroundControlsSchema = z.object({
  backgroundFolder: z.string(),
  backgroundImage: z.enum(backgroundImageOptions),
  backgroundMovesWithCamera: z.boolean(),
  background: z.string(),
});

export type BackgroundControls = z.infer<typeof backgroundControlsSchema>;

export const resolveBackgroundImageUrl = (
  backgroundFolder: string,
  backgroundImage: string,
): string | null => {
  if (backgroundImage === BACKGROUND_NONE) {
    return null;
  }

  return (
    getImageFilesInFolder(backgroundFolder).find((file) => file.sortKey === backgroundImage)?.url ??
    null
  );
};

type BackgroundLayerProps = {
  background: string;
  backgroundImageUrl: string | null;
  backgroundMovesWithCamera: boolean;
  cameraX?: number;
  tileSize?: number;
};

export const BackgroundLayer: React.FC<BackgroundLayerProps> = ({
  background,
  backgroundImageUrl,
  backgroundMovesWithCamera,
  cameraX = 0,
  tileSize = 512,
}) => {
  const { width, height } = useVideoConfig();

  if (!backgroundImageUrl) {
    return <AbsoluteFill style={{ background }} />;
  }

  if (!backgroundMovesWithCamera) {
    return (
      <AbsoluteFill style={{ background }}>
        <Img
          src={backgroundImageUrl}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      </AbsoluteFill>
    );
  }

  const offsetX = ((cameraX % tileSize) + tileSize) % tileSize;
  const tileColumns = Math.ceil(width / tileSize) + 2;
  const tileRows = Math.ceil(height / tileSize) + 2;

  return (
    <AbsoluteFill style={{ background }}>
      {Array.from({ length: tileRows * tileColumns }, (_, i) => {
        const row = Math.floor(i / tileColumns);
        const column = i % tileColumns;

        return (
          <Img
            key={`${row}-${column}`}
            src={backgroundImageUrl}
            style={{
              position: "absolute",
              width: tileSize,
              height: tileSize,
              left: column * tileSize - offsetX - tileSize,
              top: row * tileSize - tileSize,
              objectFit: "cover",
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
