namespace AttendanceManagement.SharedKernel.Exceptions;

public class DomainException : Exception
{
    public string Code { get; }

    public DomainException(string message, string code = "domain.error")
        : base(message)
    {
        Code = code;
    }
}

public sealed class NotFoundException : DomainException
{
    public NotFoundException(string resource, object key)
        : base($"{resource} with key '{key}' was not found.", "resource.not_found")
    {
    }
}

public sealed class ConflictException : DomainException
{
    public ConflictException(string message, string code = "resource.conflict")
        : base(message, code)
    {
    }
}

public sealed class AppValidationException : DomainException
{
    public IReadOnlyDictionary<string, string[]> Errors { get; }

    public AppValidationException(IReadOnlyDictionary<string, string[]> errors)
        : base("One or more validation errors occurred.", "validation.failed")
    {
        Errors = errors;
    }
}
