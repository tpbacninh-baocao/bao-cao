# -*- coding: utf-8 -*-
"""Đóng gói app Báo cáo điều hành từ mã nguồn trong nguon/.

Tạo 2 tệp ở thư mục gốc của kho (GitHub Pages phục vụ trực tiếp):
  index.html        app, gộp sẵn SheetJS, ECharts, html2canvas, jsPDF, phông Be Vietnam Pro, bản đồ 99 xã
  van-ban-den.html  trang Văn bản đến

Chạy:  cd thu-vien && npm ci --ignore-scripts && cd .. && python dong_goi.py

Bản nội bộ (mở bằng tệp ở máy mạng nội bộ chặn trang web, dữ liệu lấy từ Google Drive):
  python dong_goi.py --noi-bo <thư mục ra> [--cau-hinh <tệp cau_hinh.json>]
  → <thư mục ra>/index.html, van-ban-den.html (nhúng cau_hinh.json đã khóa), phien-ban-app.json.
  Không ghi đè 2 tệp ở thư mục gốc. Tác vụ day-len-drive.yml tạo và đưa bản này lên Drive.
Trên GitHub, tác vụ .github/workflows/dong-goi.yml tự chạy khi mã nguồn trên nhánh main thay đổi.
"""
import base64
import datetime
import hashlib
import json
import pathlib
import sys

GOC = pathlib.Path(__file__).resolve().parent
NGUON = GOC / "nguon"
NM = GOC / "thu-vien" / "node_modules"
THU_VIEN = {
    "xlsx": NM / "xlsx/dist/xlsx.full.min.js",
    "echarts": NM / "echarts/dist/echarts.min.js",
    "html2canvas": NM / "html2canvas/dist/html2canvas.min.js",
    "jspdf": NM / "jspdf/dist/jspdf.umd.min.js",
}
FONT_DIR = NM / "@fontsource/be-vietnam-pro/files"
VBDC = NGUON / "van_ban_den_chung.js"


def doc(p):
    return p.read_text(encoding="utf-8")


def ghi(p, noi_dung):
    # luôn xuống dòng kiểu LF để đóng gói ở máy nào cũng ra đúng một kết quả
    p.write_text(noi_dung, encoding="utf-8", newline="\n")
    print(f"Đã tạo {p.name} ({p.stat().st_size / 1024 / 1024:.2f} MB)")


def font_css():
    out = []
    for w in (400, 600, 700):
        for subset, rng in (("vietnamese", "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"),
                            ("latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD")):
            f = FONT_DIR / f"be-vietnam-pro-{subset}-{w}-normal.woff2"
            b64 = base64.b64encode(f.read_bytes()).decode()
            out.append("@font-face{font-family:'Be Vietnam Pro';font-style:normal;font-display:swap;"
                       f"font-weight:{w};src:url(data:font/woff2;base64,{b64}) format('woff2');unicode-range:{rng}}}")
    return "<style>\n" + "\n".join(out) + "\n</style>"


def gan_vbdc(html, ten):
    ma = "/*@@VBDC@@*/"
    assert html.count(ma) == 1, f"{ten}: thiếu ô {ma}"
    return html.replace(ma, doc(VBDC).replace("</script", "<\\/script"))


def noi_bo(html, cau_hinh, ban):
    """Chuyển một trang đã đóng gói thành bản nội bộ: nhúng cấu hình đã khóa, số hiệu bản."""
    for ma, gt in (("/*@@CAU_HINH@@*/null", cau_hinh), ("/*@@BAN@@*/''", json.dumps(ban))):
        assert html.count(ma) == 1, f"thiếu ô {ma}"
        html = html.replace(ma, gt)
    return html.replace("/*@@NOI_BO@@*/false", "true")


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ra_nb = cau_hinh_p = None
    a = sys.argv[1:]
    if "--noi-bo" in a:
        ra_nb = pathlib.Path(a[a.index("--noi-bo") + 1]).resolve()
        cau_hinh_p = pathlib.Path(a[a.index("--cau-hinh") + 1]) if "--cau-hinh" in a else GOC / "cau_hinh.json"
        ch = json.loads(cau_hinh_p.read_text(encoding="utf-8"))
        assert ch.get("maHoa") and ch.get("du"), "cau_hinh.json phải là bản đã khóa bằng mật khẩu xem"
    for p in [*THU_VIEN.values(), FONT_DIR]:
        if not p.exists():
            sys.exit(f"Thiếu thư viện: {p}. Hãy chạy: cd thu-vien && npm ci --ignore-scripts")
    html = doc(NGUON / "dieu_hanh.src.html")
    html = html.replace("<!--@@FONT@@-->", font_css())
    html = gan_vbdc(html, "dieu_hanh.src.html")
    ban_do = doc(NGUON / "ban_do_99_xa.json").replace("</", "<\\/")
    assert '"@@BANDO@@"' in html
    html = html.replace('"@@BANDO@@"', ban_do)
    for ten, p in THU_VIEN.items():
        js = doc(p).replace("</script", "<\\/script").replace("//# sourceMappingURL=", "//")
        ma = f"/*@@LIB:{ten}@@*/"
        assert ma in html, ma
        html = html.replace(ma, f"\n/* {ten} – {p.name} */\n" + js + "\n")
    vbd = gan_vbdc(doc(NGUON / "van-ban-den.html"), "van-ban-den.html")
    if ra_nb is None:
        ghi(GOC / "index.html", html)
        ghi(GOC / "van-ban-den.html", vbd)
        return
    ch = json.dumps(json.loads(cau_hinh_p.read_text(encoding="utf-8")), separators=(",", ":")).replace("</", "<\\/")
    ban = hashlib.sha256((html + vbd + ch).encode("utf-8")).hexdigest()[:12]
    ra_nb.mkdir(parents=True, exist_ok=True)
    ghi(ra_nb / "index.html", noi_bo(html, ch, ban))
    ghi(ra_nb / "van-ban-den.html", noi_bo(vbd, ch, ban))
    luc = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=7)
    ghi(ra_nb / "phien-ban-app.json", json.dumps({"ban": ban, "luc": luc.strftime("%H:%M %d/%m/%Y")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
