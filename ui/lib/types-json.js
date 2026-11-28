/* Types depuis JSON — SWIFT (by D4RK)
 *
 * Une reponse d API, ou plusieurs exemples (un tableau d objets, du JSON
 * Lines), donne les types a coller dans son code : TypeScript, Zod, Go,
 * Python (Pydantic), Rust (serde), Java (records Jackson), C# (records
 * System.Text.Json), Kotlin (kotlinx.serialization), Swift (Codable), Dart.
 *
 * Les exemples sont fondus : un champ absent d un exemple devient
 * facultatif, un champ parfois null devient nullable, un nombre tantot
 * entier tantot decimal devient decimal. Les noms de champ gardent leur
 * ecriture JSON (balises, alias) quand le langage veut une autre forme.
 * Les grands entiers sont lus sans perte et signales.
 */
import { lireJsonExact, entierHorsPlageSure } from './json-exact.js';

/* ------------------------------- Inference -------------------------------- */
const T = (k, extra) => ({ k, ...(extra || {}) });

function inferer(n) {
  if (n.type === 'chaine') return T('string');
  if (n.type === 'nombre') {
    if (/[.eE]/.test(n.brut)) return T('float');
    return T('int', { grand: entierHorsPlageSure(n.brut) && !/^-?\d{1,18}$/.test(n.brut), hors53: entierHorsPlageSure(n.brut) });
  }
  if (n.type === 'litteral') return n.brut === 'null' ? T('null') : T('bool');
  if (n.type === 'tableau') {
    let items = null;
    for (const e of n.elements) items = items ? fusion(items, inferer(e)) : inferer(e);
    return T('array', { items: items || T('jamais') });
  }
  const champs = new Map();
  for (const m of n.membres) champs.set(m.cle, { type: champs.has(m.cle) ? fusion(champs.get(m.cle).type, inferer(m.valeur)) : inferer(m.valeur), vus: 1 });
  return T('object', { champs, total: 1 });
}

function fusion(a, b) {
  if (a.k === 'jamais') return b;
  if (b.k === 'jamais') return a;
  if (a.k === 'null' && b.k === 'null') return a;
  if (a.k === 'null') return { ...b, nullable: true };
  if (b.k === 'null') return { ...a, nullable: true };
  const nullable = !!(a.nullable || b.nullable);
  if (a.k === b.k) {
    if (a.k === 'object') {
      const champs = new Map();
      for (const [nom, c] of a.champs) {
        const autre = b.champs.get(nom);
        champs.set(nom, autre ? { type: fusion(c.type, autre.type), vus: c.vus + autre.vus } : { ...c });
      }
      for (const [nom, c] of b.champs) if (!a.champs.has(nom)) champs.set(nom, { ...c });
      return T('object', { champs, total: a.total + b.total, nullable });
    }
    if (a.k === 'array') return T('array', { items: fusion(a.items, b.items), nullable });
    if (a.k === 'int') return T('int', { grand: a.grand || b.grand, hors53: a.hors53 || b.hors53, nullable });
    return { ...a, nullable };
  }
  if ((a.k === 'int' && b.k === 'float') || (a.k === 'float' && b.k === 'int')) return T('float', { nullable });
  if (a.k === 'any' || b.k === 'any') return T('any', { nullable });
  const types = [...(a.k === 'union' ? a.types : [a]), ...(b.k === 'union' ? b.types : [b])];
  const uniques = [];
  for (const t of types) if (!uniques.some(u => u.k === t.k)) uniques.push(t);
  return T('union', { types: uniques, nullable });
}

/** Le type fondu d un texte JSON ; un tableau d objets ou du JSON Lines donne le type d un element. */
export function infererTypes(texte) {
  const s = String(texte == null ? '' : texte).trim();
  if (!s) throw new Error('JSON vide');
  let racine;
  let echantillons = 1;
  try { racine = inferer(lireJsonExact(s)); } catch (e) {
    const lignes = s.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lignes.length < 2) throw e;
    let t = null;
    for (const l of lignes) t = t ? fusion(t, inferer(lireJsonExact(l))) : inferer(lireJsonExact(l));
    echantillons = lignes.length;
    return { type: t, echantillons, lignes: true };
  }
  if (racine.k === 'array' && racine.items.k === 'object') return { type: racine, echantillons: racine.items.total, liste: true };
  return { type: racine, echantillons };
}

/* --------------------------------- Noms ----------------------------------- */
const MOTS = s => String(s).replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[^A-Za-z0-9]+/).filter(Boolean);
export const pascal = s => MOTS(s).map(m => m[0].toUpperCase() + m.substring(1).toLowerCase()).join('') || 'Champ';
export const camel = s => { const p = pascal(s); return p[0].toLowerCase() + p.substring(1); };
export const serpent = s => MOTS(s).map(m => m.toLowerCase()).join('_') || 'champ';
export function singulier(s) {
  if (/ies$/i.test(s)) return s.substring(0, s.length - 3) + 'y';
  if (/(ss|sh|ch|x|z)es$/i.test(s)) return s.substring(0, s.length - 2);
  if (/[^s]s$/i.test(s)) return s.substring(0, s.length - 1);
  return s;
}
const RESERVES = new Set(['abstract', 'as', 'async', 'await', 'break', 'case', 'catch', 'class', 'const', 'continue', 'data', 'def', 'default',
  'del', 'do', 'else', 'enum', 'export', 'extends', 'false', 'final', 'finally', 'fn', 'for', 'from', 'func', 'fun', 'go', 'if', 'impl',
  'import', 'in', 'interface', 'is', 'let', 'loop', 'map', 'match', 'mod', 'move', 'mut', 'new', 'nil', 'none', 'null', 'object', 'operator',
  'override', 'package', 'pass', 'private', 'protected', 'pub', 'public', 'range', 'raise', 'ref', 'return', 'select', 'self', 'static',
  'string', 'struct', 'super', 'switch', 'this', 'throw', 'trait', 'true', 'try', 'type', 'typeof', 'use', 'val', 'var', 'void', 'when',
  'where', 'while', 'with', 'yield', 'int', 'long', 'double', 'float', 'bool', 'boolean', 'char', 'byte', 'short', 'protocol', 'extension',
  'internal', 'sealed', 'record', 'dynamic', 'required', 'late', 'chan', 'defer', 'goto', 'lambda', 'global', 'nonlocal', 'assert', 'elif',
  'except', 'unsafe', 'crate', 'dyn', 'virtual', 'readonly', 'namespace', 'using', 'out', 'params', 'event', 'decimal', 'object', 'let']);
const sur = (nom, suffixe = '_') => (/^[0-9]/.test(nom) ? 'n' + nom : RESERVES.has(nom.toLowerCase()) ? nom + suffixe : nom);
const surPascal = nom => (/^[0-9]/.test(nom) ? 'N' + nom : nom);
const identifiantJs = nom => /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(nom);

/* Les types nommes, dans l ordre de decouverte, noms uniques. */
function nommer(racine, nomRacine) {
  const structures = [];
  const pris = new Set();
  const unique = base => {
    let nom = base;
    for (let k = 2; pris.has(nom); k++) nom = base + k;
    pris.add(nom);
    return nom;
  };
  const parcourir = (t, nom) => {
    if (!t) return;
    if (t.k === 'object' && !t.nom) {
      t.nom = unique(pascal(nom));
      structures.push(t);
      for (const [cle, c] of t.champs) parcourir(c.type, cle);
    } else if (t.k === 'array') parcourir(t.items, singulier(nom));
    else if (t.k === 'union') for (const u of t.types) parcourir(u, nom);
  };
  parcourir(racine, nomRacine);
  return structures;
}

/* ------------------------------- Langages --------------------------------- */
const facultatif = (c, parent) => c.vus < parent.total;

const LANGAGES = {
  typescript: {
    nom: 'TypeScript',
    type(t) {
      const base = t.k === 'string' ? 'string' : t.k === 'int' || t.k === 'float' ? 'number' : t.k === 'bool' ? 'boolean'
        : t.k === 'null' ? 'null' : t.k === 'array' ? (/[|]/.test(this.type(t.items)) ? '(' + this.type(t.items) + ')[]' : this.type(t.items) + '[]')
        : t.k === 'object' ? t.nom : t.k === 'union' ? t.types.map(u => this.type(u)).join(' | ') : 'unknown';
      return t.nullable && t.k !== 'null' ? base + ' | null' : base;
    },
    ecrire(structures) {
      return structures.map(s => 'export interface ' + s.nom + ' {\n' + [...s.champs].map(([cle, c]) =>
        '  ' + (identifiantJs(cle) ? cle : JSON.stringify(cle)) + (facultatif(c, s) ? '?' : '') + ': ' + this.type(c.type) + ';'
        + (c.type.hors53 ? ' // integer beyond 2^53: precision lost as number' : '')).join('\n') + '\n}').join('\n\n') + '\n';
    }
  },
  zod: {
    nom: 'Zod',
    type(t) {
      const base = t.k === 'string' ? 'z.string()' : t.k === 'int' ? 'z.number().int()' : t.k === 'float' ? 'z.number()' : t.k === 'bool' ? 'z.boolean()'
        : t.k === 'null' ? 'z.null()' : t.k === 'array' ? 'z.array(' + this.type(t.items) + ')' : t.k === 'object' ? t.nom + 'Schema'
        : t.k === 'union' ? 'z.union([' + t.types.map(u => this.type(u)).join(', ') + '])' : 'z.unknown()';
      return t.nullable && t.k !== 'null' ? base + '.nullable()' : base;
    },
    ecrire(structures) {
      const ordre = [...structures].reverse();
      return "import { z } from 'zod';\n\n" + ordre.map(s => 'export const ' + s.nom + 'Schema = z.object({\n' + [...s.champs].map(([cle, c]) =>
        '  ' + (identifiantJs(cle) ? cle : JSON.stringify(cle)) + ': ' + this.type(c.type) + (facultatif(c, s) ? '.optional()' : '') + ',').join('\n')
        + '\n});\nexport type ' + s.nom + ' = z.infer<typeof ' + s.nom + 'Schema>;').join('\n\n') + '\n';
    }
  },
  go: {
    nom: 'Go',
    type(t) {
      const base = t.k === 'string' ? 'string' : t.k === 'int' ? 'int64' : t.k === 'float' ? 'float64' : t.k === 'bool' ? 'bool'
        : t.k === 'array' ? '[]' + this.type({ ...t.items, nullable: false }) : t.k === 'object' ? t.nom : 'any';
      return t.nullable && !['array', 'any', 'union', 'null'].includes(t.k) ? '*' + base : base;
    },
    ecrire(structures) {
      return structures.map(s => {
        const champs = [...s.champs].map(([cle, c]) => ['\t' + surPascal(pascal(cle)), (facultatif(c, s) && c.type.k === 'object' && !c.type.nullable ? '*' : '') + this.type(c.type), '`json:"' + cle + (facultatif(c, s) ? ',omitempty' : '') + '"`']);
        const l1 = Math.max(...champs.map(x => x[0].length), 0);
        const l2 = Math.max(...champs.map(x => x[1].length), 0);
        return 'type ' + s.nom + ' struct {\n' + champs.map(([a, b, c]) => a.padEnd(l1) + ' ' + b.padEnd(l2) + ' ' + c).join('\n') + '\n}';
      }).join('\n\n') + '\n';
    }
  },
  python: {
    nom: 'Python (Pydantic)',
    type(t) {
      const base = t.k === 'string' ? 'str' : t.k === 'int' ? 'int' : t.k === 'float' ? 'float' : t.k === 'bool' ? 'bool' : t.k === 'null' ? 'None'
        : t.k === 'array' ? 'List[' + this.type(t.items) + ']' : t.k === 'object' ? t.nom : t.k === 'union' ? 'Union[' + t.types.map(u => this.type(u)).join(', ') + ']' : 'Any';
      return t.nullable && t.k !== 'null' ? 'Optional[' + base + ']' : base;
    },
    ecrire(structures) {
      const ordre = [...structures].reverse();
      return 'from __future__ import annotations\n\nfrom typing import Any, List, Optional, Union\n\nfrom pydantic import BaseModel, Field\n\n\n'
        + ordre.map(s => 'class ' + s.nom + '(BaseModel):\n' + ([...s.champs].map(([cle, c]) => {
          const nom = sur(serpent(cle));
          const opt = facultatif(c, s);
          const type = opt && !c.type.nullable ? 'Optional[' + this.type(c.type) + ']' : this.type(c.type);
          const alias = nom !== cle ? 'alias=' + JSON.stringify(cle) : '';
          const defaut = opt ? 'default=None' : '';
          const champ = alias || defaut ? ' = Field(' + [defaut, alias].filter(Boolean).join(', ') + ')' : '';
          return '    ' + nom + ': ' + type + champ;
        }).join('\n') || '    pass')).join('\n\n\n') + '\n';
    }
  },
  rust: {
    nom: 'Rust (serde)',
    type(t) {
      const base = t.k === 'string' ? 'String' : t.k === 'int' ? 'i64' : t.k === 'float' ? 'f64' : t.k === 'bool' ? 'bool'
        : t.k === 'array' ? 'Vec<' + this.type(t.items) + '>' : t.k === 'object' ? t.nom : 'serde_json::Value';
      return t.nullable && !['any', 'union', 'null'].includes(t.k) ? 'Option<' + base + '>' : base;
    },
    ecrire(structures) {
      return 'use serde::{Deserialize, Serialize};\n\n' + structures.map(s => '#[derive(Debug, Clone, Serialize, Deserialize)]\npub struct ' + s.nom + ' {\n'
        + [...s.champs].map(([cle, c]) => {
          const nom = sur(serpent(cle), '_');
          const opt = facultatif(c, s);
          let type = this.type(c.type);
          if (opt && !type.startsWith('Option<')) type = 'Option<' + type + '>';
          const attrs = [];
          if (nom !== cle) attrs.push('rename = ' + JSON.stringify(cle));
          if (opt) attrs.push('default', 'skip_serializing_if = "Option::is_none"');
          return (attrs.length ? '    #[serde(' + attrs.join(', ') + ')]\n' : '') + '    pub ' + nom + ': ' + type + ',';
        }).join('\n') + '\n}').join('\n\n') + '\n';
    }
  },
  java: {
    nom: 'Java (records, Jackson)',
    type(t, boite) {
      const base = t.k === 'string' ? 'String' : t.k === 'int' ? (boite || t.nullable ? 'Long' : 'long') : t.k === 'float' ? (boite || t.nullable ? 'Double' : 'double')
        : t.k === 'bool' ? (boite || t.nullable ? 'Boolean' : 'boolean') : t.k === 'array' ? 'List<' + this.type(t.items, true) + '>' : t.k === 'object' ? t.nom : 'JsonNode';
      return base;
    },
    ecrire(structures) {
      return 'import com.fasterxml.jackson.annotation.JsonProperty;\nimport com.fasterxml.jackson.databind.JsonNode;\nimport java.util.List;\n\n'
        + structures.map(s => 'public record ' + s.nom + '(\n' + [...s.champs].map(([cle, c]) =>
          '    @JsonProperty(' + JSON.stringify(cle) + ') ' + this.type(c.type, facultatif(c, s)) + ' ' + sur(camel(cle))).join(',\n') + '\n) {}').join('\n\n') + '\n';
    }
  },
  csharp: {
    nom: 'C# (records, System.Text.Json)',
    type(t0) {
      const t = t0.k === 'null' ? { k: 'any', nullable: true } : t0;
      const base = t.k === 'string' ? 'string' : t.k === 'int' ? 'long' : t.k === 'float' ? 'double' : t.k === 'bool' ? 'bool'
        : t.k === 'array' ? 'List<' + this.type(t.items) + '>' : t.k === 'object' ? t.nom : 'JsonElement';
      return t.nullable && !['any', 'union', 'null'].includes(t.k) ? base + '?' : base;
    },
    ecrire(structures) {
      return 'using System.Collections.Generic;\nusing System.Text.Json;\nusing System.Text.Json.Serialization;\n\n'
        + structures.map(s => 'public record ' + s.nom + '(\n' + [...s.champs].map(([cle, c]) => {
          let type = this.type(c.type);
          if (facultatif(c, s) && !type.endsWith('?')) type += '?';
          return '    [property: JsonPropertyName(' + JSON.stringify(cle) + ')] ' + type + ' ' + surPascal(pascal(cle));
        }).join(',\n') + '\n);').join('\n\n') + '\n';
    }
  },
  kotlin: {
    nom: 'Kotlin (kotlinx.serialization)',
    type(t0) {
      const t = t0.k === 'null' ? { k: 'any', nullable: true } : t0;
      const base = t.k === 'string' ? 'String' : t.k === 'int' ? 'Long' : t.k === 'float' ? 'Double' : t.k === 'bool' ? 'Boolean'
        : t.k === 'array' ? 'List<' + this.type(t.items) + '>' : t.k === 'object' ? t.nom : 'JsonElement';
      return t.nullable && !['null'].includes(t.k) ? base + '?' : base;
    },
    ecrire(structures) {
      return 'import kotlinx.serialization.SerialName\nimport kotlinx.serialization.Serializable\nimport kotlinx.serialization.json.JsonElement\n\n'
        + structures.map(s => '@Serializable\ndata class ' + s.nom + '(\n' + [...s.champs].map(([cle, c]) => {
          const opt = facultatif(c, s);
          let type = this.type(c.type);
          if (opt && !type.endsWith('?')) type += '?';
          const nom = sur(camel(cle));
          return '    ' + (nom !== cle ? '@SerialName(' + JSON.stringify(cle) + ') ' : '') + 'val ' + nom + ': ' + type + (opt ? ' = null' : '');
        }).join(',\n') + '\n)').join('\n\n') + '\n';
    }
  },
  swift: {
    nom: 'Swift (Codable)',
    type(t0) {
      const t = t0.k === 'null' ? { k: 'any', nullable: true } : t0;
      const base = t.k === 'string' ? 'String' : t.k === 'int' ? 'Int' : t.k === 'float' ? 'Double' : t.k === 'bool' ? 'Bool'
        : t.k === 'array' ? '[' + this.type(t.items) + ']' : t.k === 'object' ? t.nom : 'JSONValue';
      return t.nullable && t.k !== 'null' ? base + '?' : base;
    },
    ecrire(structures) {
      let besoinValeur = false;
      const corps = structures.map(s => {
        const champs = [...s.champs].map(([cle, c]) => {
          let type = this.type(c.type);
          if (type.includes('JSONValue')) besoinValeur = true;
          if (facultatif(c, s) && !type.endsWith('?')) type += '?';
          return { cle, nom: sur(camel(cle)), type };
        });
        const cles = champs.some(c => c.nom !== c.cle)
          ? '\n\n    enum CodingKeys: String, CodingKey {\n' + champs.map(c => '        case ' + c.nom + (c.nom !== c.cle ? ' = ' + JSON.stringify(c.cle) : '')).join('\n') + '\n    }' : '';
        return 'struct ' + s.nom + ': Codable {\n' + champs.map(c => '    let ' + c.nom + ': ' + c.type).join('\n') + cles + '\n}';
      }).join('\n\n');
      const valeur = besoinValeur ? '\n\n/// Any JSON value.\nenum JSONValue: Codable {\n    case string(String), number(Double), bool(Bool), object([String: JSONValue]), array([JSONValue]), null\n\n    init(from decoder: Decoder) throws {\n        let c = try decoder.singleValueContainer()\n        if c.decodeNil() { self = .null }\n        else if let v = try? c.decode(Bool.self) { self = .bool(v) }\n        else if let v = try? c.decode(Double.self) { self = .number(v) }\n        else if let v = try? c.decode(String.self) { self = .string(v) }\n        else if let v = try? c.decode([JSONValue].self) { self = .array(v) }\n        else { self = .object(try c.decode([String: JSONValue].self)) }\n    }\n\n    func encode(to encoder: Encoder) throws {\n        var c = encoder.singleValueContainer()\n        switch self {\n        case .string(let v): try c.encode(v)\n        case .number(let v): try c.encode(v)\n        case .bool(let v): try c.encode(v)\n        case .object(let v): try c.encode(v)\n        case .array(let v): try c.encode(v)\n        case .null: try c.encodeNil()\n        }\n    }\n}' : '';
      return 'import Foundation\n\n' + corps + valeur + '\n';
    }
  },
  dart: {
    nom: 'Dart',
    type(t) {
      const base = t.k === 'string' ? 'String' : t.k === 'int' ? 'int' : t.k === 'float' ? 'double' : t.k === 'bool' ? 'bool'
        : t.k === 'array' ? 'List<' + this.type(t.items) + '>' : t.k === 'object' ? t.nom : 'dynamic';
      return t.nullable && !['any', 'union', 'null'].includes(t.k) ? base + '?' : base;
    },
    lire(t, expr) {
      if (t.k === 'object') return (t.nullable ? expr + ' == null ? null : ' : '') + t.nom + '.fromJson(' + expr + ' as Map<String, dynamic>)';
      if (t.k === 'array') return (t.nullable ? expr + ' == null ? null : ' : '') + '(' + expr + ' as List<dynamic>).map((e) => ' + this.lire({ ...t.items }, 'e') + ').toList()';
      if (t.k === 'float') return '(' + expr + ' as num' + (t.nullable ? '?' : '') + ')' + (t.nullable ? '?' : '') + '.toDouble()';
      if (t.k === 'any' || t.k === 'union' || t.k === 'null') return expr;
      return expr + ' as ' + this.type(t);
    },
    ecrire(structures) {
      return structures.map(s => {
        const champs = [...s.champs].map(([cle, c]) => {
          const t = facultatif(c, s) ? { ...c.type, nullable: true } : c.type;
          return { cle, nom: sur(camel(cle)), t, type: this.type(t) };
        });
        return 'class ' + s.nom + ' {\n' + champs.map(c => '  final ' + c.type + ' ' + c.nom + ';').join('\n')
          + '\n\n  ' + s.nom + '({' + champs.map(c => (c.type.endsWith('?') || c.type === 'dynamic' ? '' : 'required ') + 'this.' + c.nom).join(', ') + '});'
          + '\n\n  factory ' + s.nom + '.fromJson(Map<String, dynamic> json) => ' + s.nom + '(\n' + champs.map(c => '        ' + c.nom + ': ' + this.lire(c.t, "json['" + c.cle.replace(/'/g, "\\'") + "']") + ',').join('\n') + '\n      );'
          + '\n\n  Map<String, dynamic> toJson() => {\n' + champs.map(c => "        '" + c.cle.replace(/'/g, "\\'") + "': " + c.nom + ',').join('\n') + '\n      };\n}';
      }).join('\n\n') + '\n';
    }
  }
};

export const LANGAGES_TYPES = Object.entries(LANGAGES).map(([id, l]) => ({ id, nom: l.nom }));

/** Les types d un texte JSON, dans un langage. */
export function typesDepuisJson(texte, langage = 'typescript', { nomRacine = 'Root' } = {}) {
  const l = LANGAGES[langage];
  if (!l) throw new Error('langage inconnu : ' + langage);
  const { type, echantillons } = infererTypes(texte);
  const racine = type.k === 'array' && type.items.k === 'object' ? type.items : type;
  const structures = nommer(racine, pascal(nomRacine) || 'Root');
  if (!structures.length) throw new Error('aucun objet JSON : il n y a pas de type a ecrire');
  const avertissements = [];
  const voir = t => {
    if (!t) return;
    if (t.k === 'int' && t.hors53) avertissements.push('grand entier');
    if (t.k === 'union') avertissements.push('types melanges');
    if (t.k === 'array') voir(t.items);
    if (t.k === 'object') for (const c of t.champs.values()) voir(c.type);
  };
  voir(racine);
  return { code: l.ecrire(structures), structures: structures.length, echantillons, avertissements: [...new Set(avertissements)] };
}
