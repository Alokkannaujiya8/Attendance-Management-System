using AttendanceManagement.API.Endpoints;
using AttendanceManagement.API.Extensions;
using AttendanceManagement.Modules.Auth.Infrastructure;
using Serilog;

Log.Logger = new LoggerConfiguration()
    .WriteTo.Console()
    .CreateBootstrapLogger();

try
{
    var builder = WebApplication.CreateBuilder(args);

    builder.AddSerilogLogging();
    builder.Services
        .AddApiInfrastructure(builder.Configuration)
        .AddApplicationModules(builder.Configuration)
        .AddJwtAuthentication(builder.Configuration);

    var app = builder.Build();

    app.UseApiPipeline();

    if (app.Environment.IsDevelopment())
    {
        await DevAdminSeeder.SeedAdminAsync(app.Services, app.Configuration);
    }

    app.MapApiEndpoints();

    await app.RunAsync();
}
catch (Exception ex) when (ex is not HostAbortedException)
{
    Log.Fatal(ex, "AttendanceManagement.API terminated unexpectedly.");
}
finally
{
    await Log.CloseAndFlushAsync();
}
