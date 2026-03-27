import os
import re

try:
    import win32com.client as win32
except ModuleNotFoundError as exc:
    raise SystemExit(
        "win32com(pywin32)가 설치되어 있지 않습니다.\n"
        "프로젝트 루트(Innocurve-AI-Agent)에서:\n"
        "  poetry install\n"
        "또는 가상환경 활성화 후:\n"
        "  pip install pywin32\n"
        "설치 후 Windows에서 Excel이 설치되어 있어야 이 스크립트가 동작합니다."
    ) from exc


def main() -> None:
    script_dir = os.path.dirname(os.path.abspath(__file__))
    excel_file = os.path.normpath(os.path.join(script_dir, "..", "bus_timetable.xls"))
    output_folder = os.path.join(script_dir, "output")

    if not os.path.exists(output_folder):
        os.makedirs(output_folder)

    excel = win32.gencache.EnsureDispatch("Excel.Application")
    excel.Visible = False

    wb = excel.Workbooks.Open(os.path.abspath(excel_file))
    ws = wb.Worksheets(1)

    last_row = ws.Cells(ws.Rows.Count, 1).End(-4162).Row

    route = ""

    for r in range(1, last_row + 1):

        value = ws.Cells(r, 1).Value

        if value is None:
            continue

        text = str(value)

        # 노선 찾기 (101번 형태)
        if re.search(r"\d+번", text):
            route = re.search(r"\d+", text).group()

        # 시간표 타입 찾기
        if text in ["평일", "토요일", "휴일", "ALL", "휴,토"]:

            start_row = r
            end_row = r + 1

            while ws.Cells(end_row, 1).Value not in [None, ""]:
                end_row += 1

            rng = ws.Range(ws.Cells(start_row, 1), ws.Cells(end_row - 1, 12))

            rng.CopyPicture()

            chart = ws.ChartObjects().Add(0, 0, rng.Width, rng.Height)
            chart.Chart.Paste()

            filename = f"{route}_{text}.jpg"
            filepath = os.path.join(output_folder, filename)

            chart.Chart.Export(filepath)

            chart.Delete()

    wb.Close(False)
    excel.Quit()

    print("JPG 변환 완료")


if __name__ == "__main__":
    main()
