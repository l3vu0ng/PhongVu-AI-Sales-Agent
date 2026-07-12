export function normalizeSearchText(input: string): string {
  return input
    .toLowerCase()
    .replace(/c\+\+/g, " cpp ")
    .replace(/c#/g, " csharp ")
    .replace(/\.net\b/g, " dotnet ")
    .replace(/node\.?js/g, " nodejs ")
    .replace(/next\.?js/g, " nextjs ")
    .replace(/react\.?js/g, " reactjs ")
    .replace(/machine[\s-]?learning/g, " machine learning ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9.%\-/ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
