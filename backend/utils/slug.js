// Builds a URL slug such as "dr-jane-doe" from a doctor's name
const slugify = (text) => text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// Adds a numeric suffix when the base slug is already taken
const uniqueSlug = async (base, isTaken) => {
    let candidate = base;
    let n = 2;
    while (await isTaken(candidate)) {
        candidate = `${base}-${n}`;
        n += 1;
    }
    return candidate;
};

const doctorSlugBase = (first_name, last_name) => slugify(`dr ${first_name} ${last_name}`) || 'dr';

// Default sign-in username such as "jane.doe"
const doctorUsernameBase = (first_name, last_name) => slugify(`${first_name} ${last_name}`).replace(/-/g, '.') || 'doctor';

// Usernames are 3-40 letters, digits, dots, dashes or underscores
const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,39}$/;

module.exports = { slugify, uniqueSlug, doctorSlugBase, doctorUsernameBase, USERNAME_PATTERN };
