# Report only the first failing pre-commit hook: its status line, then the
# beginning and the end of its output within max lines. Later hooks, often
# unrelated successes, never push the actual cause out of the budget.
# When no failed hook is present, exit nonzero so the caller can show a fallback.
# Redact sensitive diagnostics, whatever their case: HTTP/2 headers are
# lowercase and environment variables uppercase.
function redact(line, lower) {
    lower = tolower(line)
    if (lower ~ /authorization:|cookie:|bearer |password|passwd|(token|secret|api[_-]?key)["']?[ ]*[=:]/)
        return "[redacted sensitive diagnostic]"
    return line
}
BEGIN {
    head = int((max + 1) / 2)
    tail = max - head
}
!found {
    if ($0 ~ /\.\.\.Failed/) {
        found = 1
        print redact($0)
    }
    next
}
# Next hook status, including "...(no files to check)Skipped".
/\.\.\..*(Passed|Skipped|Failed)$/ { exit }
/^[[:space:]]*$/ { next }
{
    count++
    if (count <= head) print redact($0)
    else if (tail > 0) last[count % tail] = redact($0)
}
END {
    if (!found) exit 1
    start = count - tail + 1
    if (start <= head) start = head + 1
    if (start > head + 1) printf "... %d lines omitted\n", start - head - 1
    if (tail > 0) for (i = start; i <= count; i++) print last[i % tail]
}
