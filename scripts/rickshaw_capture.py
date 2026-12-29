"""Store browser JPEGs and presentation times during play. Encode only after exit."""
import base64
import pathlib


class Capture:
    def __init__(self, page, directory):
        self.folder = pathlib.Path(directory)
        self.folder.mkdir(parents=True, exist_ok=False)
        self.index = (self.folder / "times.txt").open("w")
        self.count = 0
        self.session = page.context.new_cdp_session(page)
        self.session.on("Page.screencastFrame", self.frame)
        self.session.send("Page.startScreencast", dict(format="jpeg", quality=88))

    def frame(self, event):
        self.session.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})
        data = base64.b64decode(event["data"])
        (self.folder / f"{self.count}.jpg").write_bytes(data)
        print(event["metadata"]["timestamp"], file=self.index)
        self.count += 1

    def stop(self):
        self.session.send("Page.stopScreencast")
        self.session.detach()
        self.index.close()


def encode(directory, filename):
    import av
    from fractions import Fraction

    folder = pathlib.Path(directory)
    times = [float(t) for t in (folder / "times.txt").read_text().splitlines()]
    clock = Fraction(1, 1000000)
    decoder = av.CodecContext.create("mjpeg", "r")
    last = -1
    with av.open(filename, "w", options={"movflags": "+faststart"}) as out:
        stream = out.add_stream("libx264", rate=30)
        stream.options = {"crf": "22", "preset": "veryfast"}
        stream.codec_context.thread_count = 3
        stream.codec_context.time_base = clock
        stream.pix_fmt = "yuv420p"
        # Compositor events may arrive out of order. Preserve their clock.
        order = sorted(range(len(times)), key=times.__getitem__)
        for i in order:
            pts = round((times[i]-times[order[0]])*1000000)
            if pts <= last:
                continue
            last = pts
            frame, = decoder.decode(av.Packet((folder / f"{i}.jpg").read_bytes()))
            if i == order[0]:
                stream.width, stream.height = frame.width, frame.height
            frame.pts = pts
            frame.time_base = clock
            for packet in stream.encode(frame):
                out.mux(packet)
        for packet in stream.encode():
            out.mux(packet)


if __name__ == "__main__":
    import sys
    encode(*sys.argv[1:])
