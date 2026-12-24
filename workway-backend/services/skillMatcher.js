// Finds skills from the skills catalogue inside free text (CV text, job descriptions).

const db = require("../config/database");

// A few common spellings that are not covered by the catalogue name itself.
const ALIASES = {
  "node.js": ["nodejs", "node js"],
  "react": ["react.js", "reactjs"],
  "vue.js": ["vuejs", "vue"],
  "rest apis": ["rest api", "restful api", "restful apis"],
  "html & css": ["html/css", "html and css", "html5", "css3"],
  "javascript": ["es6"],
  "ms excel": ["excel", "microsoft excel"],
  "postgresql": ["postgres"],
  "ui/ux design": ["ui/ux", "ux design", "ui design"],
  "monitoring and evaluation": ["m&e", "monitoring & evaluation"],
  "customer relationship management": ["crm"],
  "seo": ["search engine optimisation", "search engine optimization"],
  "taxation": ["vat and tax", "income tax"],
  "gis mapping": ["gis"],
  "spoken english": ["english communication", "fluent english"]
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function phraseRegex(phrase) {
  // Boundaries that also work for names such as "C++", "C#" and "Node.js".
  return new RegExp(`(?<![A-Za-z0-9])${escapeRegex(phrase)}(?![A-Za-z0-9+#])`, "i");
}

function skillPatterns(skill) {
  const name = skill.name.trim();
  const key = name.toLowerCase();
  const patterns = [[phraseRegex(name)]];

  // "HTML & CSS" also matches when both parts appear separately.
  const parts = name.split(/\s*(?:&|\/|\band\b)\s*/i).filter(Boolean);
  if (parts.length > 1) {
    patterns.push(parts.map(phraseRegex));
  }

  for (const alias of ALIASES[key] || []) {
    patterns.push([phraseRegex(alias)]);
  }

  return patterns;
}

async function loadSkillCatalog() {
  const [rows] = await db.execute("SELECT id, name FROM skills ORDER BY name ASC");
  return rows;
}

// Returns [{ skill_id, name }] for every catalogue skill found in the text.
function detectSkills(text, catalog) {
  const source = String(text || "");
  if (!source.trim()) return [];

  const found = [];
  for (const skill of catalog) {
    const matched = skillPatterns(skill).some((group) => group.every((regex) => regex.test(source)));
    if (matched) {
      found.push({ skill_id: Number(skill.id), name: skill.name });
    }
  }

  return found;
}

module.exports = {
  loadSkillCatalog,
  detectSkills
};
