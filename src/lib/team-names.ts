// First name and last name only - the nickname (if set) stands in for the
// first name, e.g. name="Jacobus Albertus", nickname="Albert", surname="van
// Eeden" -> "Albert van Eeden".
export function displayShortName(name: string, surname: string, nickname: string | null): string {
  const firstName = nickname?.trim() ? nickname.trim() : name.trim().split(/\s+/)[0];
  return `${firstName} ${surname}`;
}
