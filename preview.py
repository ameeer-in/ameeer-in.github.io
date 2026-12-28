"""Build a private loopback preview. The Pages build never touches the MP3."""

import argparse
import functools
import http.server
import re
import tempfile
from pathlib import Path

import build


class PreviewHandler(http.server.SimpleHTTPRequestHandler):
    """Serve a single local MP3 with byte ranges for browser seeking."""

    def __init__(self, *args, audio, **kwargs):
        self.audio = audio
        super().__init__(*args, **kwargs)

    def send_head(self):
        port = self.server.server_port
        if self.headers.get("Host") not in {f"localhost:{port}", f"127.0.0.1:{port}"}:
            self.send_error(403)
            return None
        if self.path != "/preview-track.mp3" or not self.audio:
            return super().send_head()

        length = self.audio.stat().st_size
        start, end = 0, length - 1
        request = re.fullmatch(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
        if request:
            left, right = request.groups()
            if left:
                start = int(left)
                if right:
                    end = min(end, int(right))
            elif right:
                start = max(0, length - int(right))
            if start > end:
                self.send_response(416)
                self.send_header("Content-Range", f"bytes */{length}")
                self.end_headers()
                return None
            self.send_response(206)
            self.send_header("Content-Range", f"bytes {start}-{end}/{length}")
        else:
            self.send_response(200)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(end - start + 1))
        self.send_header("Content-Type", "audio/mpeg")
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.end_headers()
        if self.command == "GET":
            with self.audio.open("rb") as track:
                track.seek(start)
                remaining = end - start + 1
                while remaining > 0:
                    data = track.read(min(remaining, 65536))
                    if not data:
                        break
                    try:
                        self.wfile.write(data)
                    except (BrokenPipeError, ConnectionResetError):
                        break  # Browser canceled the previous request after seeking.
                    remaining -= len(data)
        return None


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument(
        "--audio", type=Path, help="Optional local MP3 for private playback"
    )
    args = parser.parse_args()
    if args.audio and not args.audio.is_file():
        parser.error("Audio file not found")
    with tempfile.TemporaryDirectory(prefix="ameer-") as folder:
        build.SITE = Path(folder) / "site"
        build.PREVIEW_AUDIO = bool(args.audio)
        build.main()
        handler = functools.partial(
            PreviewHandler, audio=args.audio, directory=build.SITE
        )
        with http.server.ThreadingHTTPServer(
            ("127.0.0.1", args.port), handler
        ) as server:
            print(f"Preview at http://localhost:{args.port}", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()
