using Ecommerce.Shared.Infrastructure.Backups;
using Ecommerce.Shared.Kernel;

namespace Ecommerce.Api.Endpoints;

/// <summary>The owner's dashboard card: did last night's backup work, and is there a second copy?</summary>
public static class BackupStatusEndpoints
{
    public static IEndpointRouteBuilder MapBackupStatusEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/admin/backup-status", (IWebHostEnvironment env, IConfiguration config) =>
        {
            var folder = config["Backup:StatusFolder"] is { Length: > 0 } f
                ? Path.GetFullPath(f, env.ContentRootPath)
                : Path.Combine(env.ContentRootPath, "App_Data");
            var status = BackupStatus.Evaluate(BackupStatus.Read(folder), DateTimeOffset.UtcNow, env.IsDevelopment());
            return Results.Ok(ApiResponse<BackupStatusDto>.SuccessResponse(status));
        }).WithTags("Backup").RequireAuthorization("AdminOnly");

        return app;
    }
}
