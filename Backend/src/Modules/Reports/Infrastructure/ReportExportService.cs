using AttendanceManagement.Modules.Reports.Contracts;
using ClosedXML.Excel;
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace AttendanceManagement.Modules.Reports.Infrastructure;

public interface IReportExportService
{
    byte[] GenerateExcel(AttendanceReportDto report);
    byte[] GeneratePdf(AttendanceReportDto report);
}

public sealed class ReportExportService : IReportExportService
{
    public byte[] GenerateExcel(AttendanceReportDto report)
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.Worksheets.Add("Attendance Report");

        sheet.Cell(1, 1).Value = report.Title;
        sheet.Cell(1, 1).Style.Font.Bold = true;
        sheet.Cell(1, 1).Style.Font.FontSize = 14;
        sheet.Range(1, 1, 1, 9).Merge();

        sheet.Cell(2, 1).Value = $"Period: {report.FromDate:yyyy-MM-dd} to {report.ToDate:yyyy-MM-dd} | Records: {report.TotalRecords} | Present: {report.PresentCount} | Absent: {report.AbsentCount} | Half-Day: {report.HalfDayCount} | On Leave: {report.OnLeaveCount} | Total Hours: {report.TotalWorkingHours:0.00}";
        sheet.Range(2, 1, 2, 9).Merge();

        var headers = new[] { "Date", "Code", "Employee", "Department", "Check-In", "Check-Out", "Hours", "Status", "Late/Early" };
        for (var i = 0; i < headers.Length; i++)
        {
            var cell = sheet.Cell(4, i + 1);
            cell.Value = headers[i];
            cell.Style.Font.Bold = true;
            cell.Style.Font.FontColor = XLColor.White;
            cell.Style.Fill.BackgroundColor = XLColor.FromHtml("#0f172a");
        }

        var row = 5;
        foreach (var r in report.Records)
        {
            sheet.Cell(row, 1).Value = r.AttendanceDate.ToString("yyyy-MM-dd");
            sheet.Cell(row, 2).Value = r.EmployeeCode;
            sheet.Cell(row, 3).Value = r.EmployeeName;
            sheet.Cell(row, 4).Value = r.Department;
            sheet.Cell(row, 5).Value = r.CheckInTime?.ToString("HH:mm") ?? "—";
            sheet.Cell(row, 6).Value = r.CheckOutTime?.ToString("HH:mm") ?? "—";
            sheet.Cell(row, 7).Value = r.WorkingHours;
            sheet.Cell(row, 8).Value = r.Status;
            sheet.Cell(row, 9).Value = string.Join(", ",
                new[] { r.IsLate ? "Late" : null, r.IsEarlyDeparture ? "Early" : null }
                .Where(x => x is not null));
            row++;
        }

        sheet.Columns().AdjustToContents();

        using var ms = new MemoryStream();
        workbook.SaveAs(ms);
        return ms.ToArray();
    }

    public byte[] GeneratePdf(AttendanceReportDto report)
    {
        QuestPDF.Settings.License = LicenseType.Community;

        return Document.Create(container =>
        {
            container.Page(page =>
            {
                page.Size(PageSizes.A4.Landscape());
                page.Margin(24);
                page.DefaultTextStyle(x => x.FontSize(9));

                page.Header().Column(col =>
                {
                    col.Item().Text(report.Title).FontSize(16).Bold().FontColor("#0f172a");
                    col.Item().Text($"Period: {report.FromDate:yyyy-MM-dd} to {report.ToDate:yyyy-MM-dd}   |   Total: {report.TotalRecords}   |   Present: {report.PresentCount}   |   Absent: {report.AbsentCount}   |   Half-Day: {report.HalfDayCount}   |   On Leave: {report.OnLeaveCount}   |   Hours: {report.TotalWorkingHours:0.00}")
                        .FontSize(9).FontColor("#475569");
                    col.Item().PaddingTop(6).LineHorizontal(1).LineColor("#cbd5e1");
                });

                page.Content().PaddingTop(10).Table(table =>
                {
                    table.ColumnsDefinition(columns =>
                    {
                        columns.ConstantColumn(68);
                        columns.ConstantColumn(65);
                        columns.RelativeColumn(2);
                        columns.RelativeColumn(1.4f);
                        columns.ConstantColumn(52);
                        columns.ConstantColumn(52);
                        columns.ConstantColumn(45);
                        columns.ConstantColumn(58);
                        columns.ConstantColumn(60);
                    });

                    table.Header(header =>
                    {
                        foreach (var h in new[] { "Date", "Code", "Employee", "Department", "In", "Out", "Hours", "Status", "Flags" })
                        {
                            header.Cell().Background("#0f172a").Padding(5).Text(h).FontColor(Colors.White).Bold();
                        }
                    });

                    foreach (var r in report.Records)
                    {
                        var flags = string.Join(", ",
                            new[] { r.IsLate ? "Late" : null, r.IsEarlyDeparture ? "Early" : null }
                            .Where(x => x is not null));

                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.AttendanceDate.ToString("yyyy-MM-dd"));
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.EmployeeCode);
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.EmployeeName);
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.Department);
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.CheckInTime?.ToString("HH:mm") ?? "—");
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.CheckOutTime?.ToString("HH:mm") ?? "—");
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.WorkingHours.ToString("0.00"));
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(r.Status);
                        table.Cell().BorderBottom(0.5f).BorderColor("#e2e8f0").Padding(4).Text(string.IsNullOrEmpty(flags) ? "—" : flags);
                    }
                });

                page.Footer().AlignRight().Text(x =>
                {
                    x.Span("Attendance Management System • Generated ").FontColor("#64748b");
                    x.Span(DateTime.Now.ToString("yyyy-MM-dd HH:mm")).FontColor("#64748b");
                });
            });
        }).GeneratePdf();
    }
}
