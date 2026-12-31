#!/bin/sh
# Render final: 6 subcuadros por cuadro, promediados (obturador de 180°)
set -e
cd "$(dirname "$0")/.."
mkdir -p out
N=6
npx remotion render src/Root.tsx Wrapped out/sub.mp4 --props="{\"samples\":$N,\"shutter\":0.5,\"sound\":false}" --concurrency=8 --jpeg-quality=96 --crf=10 --x264-preset=veryfast --color-space=bt709 --muted --log=error
ffmpeg -v error -y -i out/sub.mp4 -i public/soundtrack-linkedin-wrapup.mp3 \
  -vf "tmix=frames=$N,select='eq(mod(n\,$N)\,$((N-1)))',setpts=N/60/TB" -r 60 -t 30 \
  -map 0:v -map 1:a \
  -c:v libx264 -preset slow -crf 15 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv \
  -c:a aac -b:a 256k -movflags +faststart "${1:-out/posted2026.mp4}"
rm out/sub.mp4
