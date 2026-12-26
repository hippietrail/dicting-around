import CoreText
import Foundation

struct DictFontSpec {
    let id: String
    let label: String
    let size: CGFloat
    let candidates: [String]
}

let tabSpecs: [DictFontSpec] = [
    DictFontSpec(id: "american-heritage", label: "AHD", size: 13, candidates: ["Minion New", "Times"]),
    DictFontSpec(id: "britannica", label: "Britannica", size: 13, candidates: ["Georgia"]),
    DictFontSpec(id: "cambridge", label: "Cambridge", size: 13, candidates: ["Arial", "Helvetica"]),
    DictFontSpec(id: "chambers", label: "Chambers", size: 13, candidates: ["Lucida Grande", "Verdana"]),
    DictFontSpec(id: "collins", label: "Collins", size: 12, candidates: ["Roboto Slab", "Rockwell", "Georgia"]),
    DictFontSpec(id: "longman", label: "Longman", size: 13, candidates: ["Helvetica Neue", "Arial"]),
    DictFontSpec(id: "merriam-webster", label: "M-W", size: 13, candidates: ["Charter", "Georgia"]),
    DictFontSpec(id: "oed", label: "OED", size: 13, candidates: ["Source Sans 3", "Helvetica Neue", "Arial"]),
    DictFontSpec(id: "oxford-learners", label: "Oxford Learner's", size: 13, candidates: ["Calibri", "Helvetica Neue", "Arial"]),
]

let availableFamilies = Set(
    (CTFontManagerCopyAvailableFontFamilyNames() as? [String]) ?? []
)

func resolveFont(_ spec: DictFontSpec) -> (resolved: String, font: CTFont) {
    for name in spec.candidates where availableFamilies.contains(name) {
        return (name, CTFontCreateWithName(name as CFString, spec.size, nil))
    }
    return ("SystemDefault", CTFontCreateWithName(".AppleSystemUIFont" as CFString, spec.size, nil))
}

print("=== 1. TAB FONT METRICS & BASELINE OFFSETS ===")
let resolvedTabs = tabSpecs.map { spec -> (DictFontSpec, String, CTFont, CGFloat) in
    let (name, font) = resolveFont(spec)
    let asc = CTFontGetAscent(font)
    let desc = CTFontGetDescent(font)
    // Inside a 16px line-height box, text baseline sits roughly at: (16 - (asc + desc))/2 + asc
    let baselineInBox = (16.0 - (asc + desc)) / 2.0 + asc
    return (spec, name, font, baselineInBox)
}

let refBaseline = resolvedTabs.first { $0.0.id == "cambridge" }?.3 ?? 12.0

for (spec, name, font, baseline) in resolvedTabs {
    let delta = refBaseline - baseline
    let asc = String(format: "%.2f", CTFontGetAscent(font))
    let desc = String(format: "%.2f", CTFontGetDescent(font))
    let xh = String(format: "%.2f", CTFontGetXHeight(font))
    let shift = String(format: "%+.1fpx", delta)
    print("\(spec.id.padding(toLength: 18, withPad: " ", startingAt: 0)) | \(name.padding(toLength: 16, withPad: " ", startingAt: 0)) | asc=\(asc) desc=\(desc) xH=\(xh) | suggested translateY(\(shift))")
}

print("\n=== 2. READER PHONETIC & IPA GLYPH COVERAGE ===")
let ipaScalars = Array("əɪʊɛæɒɔˈˌ".unicodeScalars)       // Core IPA
let americanScalars = Array("ĭŏŭāēīōū′".unicodeScalars)  // AHD / M-W respelling marks
let readerCandidates = [
    "Gentium Plus", "Charis SIL", "Doulos SIL", "Lucida Grande",
    "Noto Sans", "DejaVu Sans", "Helvetica Neue", "Georgia", "Times New Roman"
]

for family in readerCandidates {
    guard availableFamilies.contains(family) else {
        print("\(family.padding(toLength: 18, withPad: " ", startingAt: 0)) | (not installed)")
        continue
    }
    let font = CTFontCreateWithName(family as CFString, 15, nil)
    let charSet = CTFontCopyCharacterSet(font) as CharacterSet
    let ipaMiss = ipaScalars.filter { !charSet.contains($0) }.map { String($0) }
    let usMiss = americanScalars.filter { !charSet.contains($0) }.map { String($0) }
    let ipaStatus = ipaMiss.isEmpty ? "FULL" : "missing: \(ipaMiss.joined())"
    let usStatus = usMiss.isEmpty ? "FULL" : "missing: \(usMiss.joined())"
    print("\(family.padding(toLength: 18, withPad: " ", startingAt: 0)) | IPA: \(ipaStatus.padding(toLength: 18, withPad: " ", startingAt: 0)) | AHD/M-W: \(usStatus)")
}
