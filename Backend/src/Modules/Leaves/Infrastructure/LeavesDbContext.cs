using AttendanceManagement.Modules.Leaves.Domain;
using AttendanceManagement.SharedKernel.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace AttendanceManagement.Modules.Leaves.Infrastructure;

public sealed class LeavesDbContext(DbContextOptions<LeavesDbContext> options) : DbContext(options)
{
    public const string Schema = "leaves";

    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.HasDefaultSchema(Schema);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(LeavesDbContext).Assembly);
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        foreach (var entry in ChangeTracker.Entries<BaseEntity>())
        {
            if (entry.State == EntityState.Added && entry.Entity.CreatedAt == default)
                entry.Entity.CreatedAt = now;
            else if (entry.State == EntityState.Modified)
                entry.Entity.UpdatedAt = now;
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}

internal sealed class LeaveRequestConfiguration : IEntityTypeConfiguration<LeaveRequest>
{
    public void Configure(EntityTypeBuilder<LeaveRequest> builder)
    {
        builder.ToTable("LeaveRequests");
        builder.HasKey(l => l.Id);

        builder.Property(l => l.LeaveType)
               .HasConversion<string>()
               .HasMaxLength(20)
               .IsRequired();
        builder.Property(l => l.Status)
               .HasConversion<string>()
               .HasMaxLength(20)
               .IsRequired();
        builder.Property(l => l.TotalDays).HasPrecision(5, 2);
        builder.Property(l => l.Reason).IsRequired().HasMaxLength(1000);
        builder.Property(l => l.ReviewRemarks).HasMaxLength(500);

        builder.HasIndex(l => new { l.EmployeeId, l.Status, l.StartDate });
        builder.HasIndex(l => l.Status);
    }
}
