#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

#ifdef __EMSCRIPTEN__
#include <emscripten/emscripten.h>
#define EXPORT extern "C" EMSCRIPTEN_KEEPALIVE
#else
#define EXPORT extern "C"
#endif

namespace {

struct Vec3 {
    float x, y, z;
    Vec3 operator+(const Vec3& o) const { return {x + o.x, y + o.y, z + o.z}; }
    Vec3 operator-(const Vec3& o) const { return {x - o.x, y - o.y, z - o.z}; }
    Vec3 operator*(float s) const { return {x * s, y * s, z * s}; }
};

inline float dot(const Vec3& a, const Vec3& b) {
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

inline Vec3 cross(const Vec3& a, const Vec3& b) {
    return {
        a.y * b.z - a.z * b.y,
        a.z * b.x - a.x * b.z,
        a.x * b.y - a.y * b.x
    };
}

inline float length(const Vec3& v) {
    return std::sqrt(dot(v, v));
}

inline Vec3 normalize(const Vec3& v) {
    float l = length(v);
    return (l > 1e-6f) ? v * (1.0f / l) : Vec3{0.0f, 1.0f, 0.0f};
}

inline Vec3 rotateAroundAxis(const Vec3& v, const Vec3& axis, float angle) {
    float c = std::cos(angle);
    float s = std::sin(angle);
    return v * c + cross(axis, v) * s + axis * (dot(axis, v) * (1.0f - c));
}

inline float smoothstep(float edge0, float edge1, float x) {
    float t = std::clamp((x - edge0) / (edge1 - edge0), 0.0f, 1.0f);
    return t * t * (3.0f - 2.0f * t);
}

inline float angularDiff(float a, float b) {
    float d = std::fmod(a - b + 3.14159265f, 6.2831853f);
    if (d < 0.0f) d += 6.2831853f;
    return d - 3.14159265f;
}

struct Rng {
    uint32_t state;
    explicit Rng(uint32_t seed) : state(seed ? seed : 0x6D2B79F5u) {}
    uint32_t nextU32() {
        uint32_t x = state;
        x ^= x << 13;
        x ^= x >> 17;
        x ^= x << 5;
        state = x;
        return x;
    }
    float nextFloat() {
        return static_cast<float>(nextU32() >> 8) * (1.0f / 16777216.0f);
    }
    float range(float minVal, float maxVal) {
        return minVal + (maxVal - minVal) * nextFloat();
    }
};

// --- Deterministischer 3D-Gradient-Noise ---
constexpr std::array<uint8_t, 512> buildPermTable() {
    std::array<uint8_t, 512> p{};
    for (int i = 0; i < 256; ++i) p[i] = static_cast<uint8_t>(i);
    uint32_t seed = 0x9E3779B9u;
    for (int i = 255; i > 0; --i) {
        seed ^= seed << 13;
        seed ^= seed >> 17;
        seed ^= seed << 5;
        int j = static_cast<int>(seed % static_cast<uint32_t>(i + 1));
        uint8_t tmp = p[i];
        p[i] = p[j];
        p[j] = tmp;
    }
    for (int i = 0; i < 256; ++i) p[256 + i] = p[i];
    return p;
}

constexpr auto kPerm = buildPermTable();

inline float fadeQuintic(float t) {
    return t * t * t * (t * (t * 6.0f - 15.0f) + 10.0f);
}

inline float grad3D(uint8_t hash, float x, float y, float z) {
    uint8_t h = hash & 15u;
    float u = (h < 8u) ? x : y;
    float v = (h < 4u) ? y : ((h == 12u || h == 14u) ? x : z);
    return (((h & 1u) == 0u) ? u : -u) + (((h & 2u) == 0u) ? v : -v);
}

float noise3D(const Vec3& p) {
    int X = static_cast<int>(std::floor(p.x)) & 255;
    int Y = static_cast<int>(std::floor(p.y)) & 255;
    int Z = static_cast<int>(std::floor(p.z)) & 255;

    float x = p.x - std::floor(p.x);
    float y = p.y - std::floor(p.y);
    float z = p.z - std::floor(p.z);

    float u = fadeQuintic(x);
    float v = fadeQuintic(y);
    float w = fadeQuintic(z);

    int A  = kPerm[X] + Y;
    int AA = kPerm[A] + Z;
    int AB = kPerm[A + 1] + Z;
    int B  = kPerm[X + 1] + Y;
    int BA = kPerm[B] + Z;
    int BB = kPerm[B + 1] + Z;

    float x1 = std::lerp(grad3D(kPerm[AA], x, y, z),         grad3D(kPerm[BA], x - 1.0f, y, z), u);
    float x2 = std::lerp(grad3D(kPerm[AB], x, y - 1.0f, z),  grad3D(kPerm[BB], x - 1.0f, y - 1.0f, z), u);
    float y1 = std::lerp(x1, x2, v);

    float x3 = std::lerp(grad3D(kPerm[AA + 1], x, y, z - 1.0f),        grad3D(kPerm[BA + 1], x - 1.0f, y, z - 1.0f), u);
    float x4 = std::lerp(grad3D(kPerm[AB + 1], x, y - 1.0f, z - 1.0f), grad3D(kPerm[BB + 1], x - 1.0f, y - 1.0f, z - 1.0f), u);
    float y2 = std::lerp(x3, x4, v);

    return std::lerp(y1, y2, w);
}

float fbm3D(Vec3 p, int octaves = 3, float lacunarity = 2.03f, float gain = 0.5f) {
    float sum = 0.0f;
    float amp = 0.5f;
    for (int i = 0; i < octaves; ++i) {
        sum += amp * noise3D(p);
        p = p * lacunarity + Vec3{13.7f, 7.3f, 19.1f};
        amp *= gain;
    }
    return sum;
}

float ridgedFbm3D(Vec3 p, int octaves = 3) {
    float sum = 0.0f;
    float amp = 0.5f;
    for (int i = 0; i < octaves; ++i) {
        float n = 1.0f - std::abs(noise3D(p));
        sum += amp * (n * n);
        p = p * 2.12f + Vec3{5.2f, 11.8f, 3.4f};
        amp *= 0.5f;
    }
    return sum;
}

Vec3 evalCatmullRom(const std::vector<Vec3>& pts, float t) {
    int n = static_cast<int>(pts.size());
    float scaled = std::clamp(t, 0.0f, 0.9999f) * (n - 1);
    int idx = static_cast<int>(scaled);
    float u = scaled - idx;

    const Vec3& p0 = pts[std::max(0, idx - 1)];
    const Vec3& p1 = pts[idx];
    const Vec3& p2 = pts[std::min(n - 1, idx + 1)];
    const Vec3& p3 = pts[std::min(n - 1, idx + 2)];

    float u2 = u * u;
    float u3 = u2 * u;

    return (p1 * 2.0f +
            (p2 - p0) * u +
            (p0 * 2.0f - p1 * 5.0f + p2 * 4.0f - p3) * u2 +
            (p1 * 3.0f - p0 - p2 * 3.0f + p3) * u3) * 0.5f;
}

struct Frame {
    Vec3 pos;
    Vec3 tangent;
    Vec3 normal;
    Vec3 binormal;
};

struct PathologyAnchor {
    int id;
    float t;
    float theta;
    float sizeMm;
    int morphType;
    // category:
    // 0 = Divertikel
    // 1 = Einzelpolyp
    // 2 = Umschriebenes Kolonkarzinom
    // 3 = Rektumkarzinom
    // 4 = Subtotal stenosierendes Karzinom
    // 5 = Polypenrasen
    int category;
    Vec3 worldPos;
    Vec3 inwardNormal;
};

struct DivSpec {
    float t0;
    float th0;
    float tRad;
    float thRad;
    float depth;
    float ostiumR;
};

constexpr std::array<DivSpec, 12> kSigmoidDiverticula = {{
    { 0.165f,  0.50f, 0.0085f, 0.23f, 0.80f, 0.31f },
    { 0.177f, -1.35f, 0.0095f, 0.25f, 0.92f, 0.35f },
    { 0.189f,  2.15f, 0.0082f, 0.22f, 0.76f, 0.29f },
    { 0.200f, -0.25f, 0.0105f, 0.27f, 0.98f, 0.39f },
    { 0.211f,  1.25f, 0.0092f, 0.24f, 0.86f, 0.34f },
    { 0.221f, -2.20f, 0.0095f, 0.25f, 0.92f, 0.36f },
    { 0.231f,  0.22f, 0.0110f, 0.28f, 1.05f, 0.41f },
    { 0.240f, -1.10f, 0.0098f, 0.26f, 0.95f, 0.37f },
    { 0.250f,  1.78f, 0.0090f, 0.24f, 0.88f, 0.34f },
    { 0.261f, -0.52f, 0.0102f, 0.26f, 0.96f, 0.38f },
    { 0.273f,  2.55f, 0.0088f, 0.23f, 0.82f, 0.32f },
    { 0.286f, -1.70f, 0.0092f, 0.24f, 0.86f, 0.33f }
}};

class ColonEngine {
public:
    static constexpr int RINGS = 540;
    static constexpr int SEGS = 64;
    static constexpr int STRIDE = SEGS + 1;

    std::vector<Frame> frames;
    std::vector<PathologyAnchor> anchors;
    std::vector<DivSpec> activeDiverticula;

    bool hasRectalCarcinomaWall = false;
    float rectalCarcinomaT = 0.068f;
    float rectalCarcinomaTheta = -0.35f;

    bool hasCarcinomaWall = false;
    float carcinomaT = 0.735f;
    float carcinomaTheta = 0.25f;

    bool hasStenosingWall = false;
    float stenosingT = 0.835f;
    float stenosingTheta = 0.15f;

    std::vector<float> positions;
    std::vector<float> normals;
    std::vector<float> colors;
    std::vector<float> uvs;
    std::vector<uint32_t> indices;

    std::vector<float> lesionPositions;
    std::vector<float> lesionNormals;
    std::vector<float> lesionColors;
    std::vector<float> lesionUvs;
    std::vector<uint32_t> lesionIndices;

    // 4 Materialgruppen im Loesions-Mesh:
    // [0 .. divEnd)       -> Material 0: Divertikel
    // [divEnd .. polypEnd)-> Material 1: Einzelpolypen + Polypenrasen
    // [polypEnd .. carcEnd)-> Material 2: Rektumkarzinom + Umschriebenes Kolonkarzinom
    // [carcEnd .. total)  -> Material 3: Subtotal stenosierendes Karzinom (360° zirkulaer)
    int lesionDiverticulaIndexEnd = 0;
    int lesionPolypIndexEnd = 0;
    int lesionCarcinomaIndexEnd = 0;

    void ensureCenterline() {
        if (!frames.empty()) return;
        std::vector<Vec3> ctrl = {
            {  0.0f, -18.0f,  10.0f }, // 0: Rektum
            { -2.5f, -15.0f,   5.0f }, // 1: Uebergang Rektum-Sigma
            { -8.5f, -12.0f,   8.0f }, // 2: Sigmaschlinge Bogen 1
            {-12.0f,  -8.0f,   1.0f }, // 3: Sigmaschlinge Bogen 2
            {-11.5f,  -2.0f,  -2.0f }, // 4: Colon descendens kaudal
            {-11.0f,   8.0f,  -2.5f }, // 5: Colon descendens kranial
            {-10.5f,  16.0f,  -1.0f }, // 6: Flexura lienalis
            { -4.0f,  14.5f,   3.5f }, // 7: Colon transversum links
            {  3.5f,  13.5f,   4.0f }, // 8: Colon transversum rechts
            { 10.5f,  15.5f,  -0.5f }, // 9: Flexura hepatica
            { 11.5f,   7.0f,  -2.0f }, // 10: Colon ascendens kranial
            { 11.5f,  -3.0f,  -1.5f }, // 11: Colon ascendens kaudal
            { 11.0f,  -7.5f,   0.2f }, // 12: Zoekum / Bauhin-Klappe
            {  6.6f,  -6.8f,   1.7f }, // 13: Terminales Ileum (Verlauf nach medial)
            {  2.4f,  -5.6f,   2.4f }  // 14: Terminales Ileum (geschlossene Schleimhautkuppel)
        };

        frames.resize(RINGS);
        for (int i = 0; i < RINGS; ++i) {
            float t = static_cast<float>(i) / (RINGS - 1);
            frames[i].pos = evalCatmullRom(ctrl, t);
        }

        for (int i = 0; i < RINGS; ++i) {
            Vec3 prev = frames[std::max(0, i - 1)].pos;
            Vec3 next = frames[std::min(RINGS - 1, i + 1)].pos;
            frames[i].tangent = normalize(next - prev);
        }

        Vec3 up = {0.0f, 0.0f, 1.0f};
        if (std::abs(dot(frames[0].tangent, up)) > 0.9f) up = {1.0f, 0.0f, 0.0f};
        frames[0].normal = normalize(cross(frames[0].tangent, up));
        frames[0].binormal = cross(frames[0].tangent, frames[0].normal);

        for (int i = 1; i < RINGS; ++i) {
            Vec3 t0 = frames[i - 1].tangent;
            Vec3 t1 = frames[i].tangent;
            Vec3 axis = cross(t0, t1);
            if (length(axis) > 1e-6f) {
                axis = normalize(axis);
                float angle = std::acos(std::clamp(dot(t0, t1), -1.0f, 1.0f));
                frames[i].normal = normalize(rotateAroundAxis(frames[i - 1].normal, axis, angle));
            } else {
                frames[i].normal = frames[i - 1].normal;
            }
            frames[i].binormal = cross(t1, frames[i].normal);
        }
    }

    void buildTeachingMode() {
        activeDiverticula.assign(kSigmoidDiverticula.begin(), kSigmoidDiverticula.end());

        hasRectalCarcinomaWall = true;
        rectalCarcinomaT = 0.068f;
        rectalCarcinomaTheta = -0.35f;

        hasCarcinomaWall = true;
        carcinomaT = 0.735f;
        carcinomaTheta = 0.25f;

        hasStenosingWall = true;
        stenosingT = 0.835f;
        stenosingTheta = 0.15f;

        ensureCenterline();
        buildColonWall();
        buildTeachingLesions();
    }

    void buildSearchMode(uint32_t seed) {
        activeDiverticula.clear();
        hasRectalCarcinomaWall = false;
        hasCarcinomaWall = false;
        hasStenosingWall = false;
        ensureCenterline();
        buildColonWall();
        buildRandomSearchPolyps(seed);
    }

    void buildFindingsMode(uint32_t seed) {
        ensureCenterline();
        Rng rng(seed);

        // 1. Blande Sigmadivertikulose (3 bis 7 zufaellige Divertikel im Sigma)
        activeDiverticula.clear();
        int divCount = 3 + static_cast<int>(rng.nextU32() % 5u);
        for (int i = 0; i < divCount; ++i) {
            float t = 0.16f;
            float th = 0.0f;
            for (int attempt = 0; attempt < 30; ++attempt) {
                t = rng.range(0.155f, 0.288f);
                th = rng.range(-3.14159f, 3.14159f);
                bool ok = true;
                for (const auto& existing : activeDiverticula) {
                    if (std::abs(existing.t0 - t) < 0.015f && std::abs(angularDiff(existing.th0, th)) < 0.55f) {
                        ok = false;
                        break;
                    }
                }
                if (ok) break;
            }
            float scale = rng.range(0.82f, 1.18f);
            activeDiverticula.push_back({
                t,
                th,
                0.0092f * scale,
                0.24f * scale,
                0.85f * scale,
                0.34f * scale
            });
        }

        // 2. Zufaelliger Karzinom-Typ:
        //    0 = Rektumkarzinom, 1 = Umschriebenes Kolonkarzinom, 2 = Subtotal stenosierendes Kolonkarzinom
        hasRectalCarcinomaWall = false;
        hasCarcinomaWall = false;
        hasStenosingWall = false;

        int carcinomaVariant = static_cast<int>(rng.nextU32() % 3u);
        float chosenCarcT = 0.735f;
        float chosenCarcSizeMm = 23.0f;

        if (carcinomaVariant == 0) {
            hasRectalCarcinomaWall = true;
            rectalCarcinomaT = rng.range(0.050f, 0.105f);
            rectalCarcinomaTheta = rng.range(-3.14159f, 3.14159f);
            chosenCarcT = rectalCarcinomaT;
            chosenCarcSizeMm = std::round(rng.range(21.0f, 28.0f) * 10.0f) / 10.0f;
        } else if (carcinomaVariant == 1) {
            hasCarcinomaWall = true;
            carcinomaT = rng.range(0.35f, 0.82f);
            carcinomaTheta = rng.range(-3.14159f, 3.14159f);
            chosenCarcT = carcinomaT;
            chosenCarcSizeMm = std::round(rng.range(18.5f, 25.5f) * 10.0f) / 10.0f;
        } else {
            hasStenosingWall = true;
            stenosingT = rng.range(0.36f, 0.82f);
            stenosingTheta = rng.range(-3.14159f, 3.14159f);
            chosenCarcT = stenosingT;
            chosenCarcSizeMm = std::round(rng.range(34.0f, 44.0f) * 10.0f) / 10.0f;
        }

        // 3. Ein zufaelliger Polypenrasen (beetfoermige Ansammlung zahlreicher Polypen)
        float carpetT = 0.48f;
        float carpetTheta = 0.0f;
        for (int attempt = 0; attempt < 40; ++attempt) {
            carpetT = rng.range(0.32f, 0.82f);
            carpetTheta = rng.range(-3.14159f, 3.14159f);
            if (std::abs(carpetT - chosenCarcT) >= 0.085f) break;
        }
        float carpetSizeMm = std::round(rng.range(32.0f, 42.0f) * 10.0f) / 10.0f;
        uint32_t carpetSeed = rng.nextU32();

        // 4. 2 bis 4 einzelne Polypen unterschiedlicher Groesse an zufaelligen Orten
        struct PolypSpec {
            float t;
            float theta;
            float sizeMm;
            int morphType;
            float phase;
        };
        std::vector<PolypSpec> polypSpecs;
        int polypCount = 2 + static_cast<int>(rng.nextU32() % 3u);
        for (int i = 0; i < polypCount; ++i) {
            float t = 0.55f;
            float th = 0.0f;
            for (int attempt = 0; attempt < 40; ++attempt) {
                t = rng.range(0.14f, 0.85f);
                th = rng.range(-3.14159f, 3.14159f);
                if (std::abs(t - chosenCarcT) < 0.065f) continue;
                if (std::abs(t - carpetT) < 0.060f) continue;
                bool nearDiv = false;
                for (const auto& d : activeDiverticula) {
                    if (std::abs(d.t0 - t) < 0.022f && std::abs(angularDiff(d.th0, th)) < 0.65f) {
                        nearDiv = true;
                        break;
                    }
                }
                if (nearDiv) continue;
                bool nearPolyp = false;
                for (const auto& p : polypSpecs) {
                    if (std::abs(p.t - t) < 0.035f && std::abs(angularDiff(p.theta, th)) < 0.70f) {
                        nearPolyp = true;
                        break;
                    }
                }
                if (!nearPolyp) break;
            }
            float sizeMm = std::round(rng.range(4.5f, 15.0f) * 10.0f) / 10.0f;
            int morphType = (sizeMm >= 8.5f && rng.nextFloat() > 0.25f) ? 1 : 0;
            float phase = (morphType == 1) ? rng.range(-0.22f, 0.22f) : rng.range(0.0f, 6.28f);
            polypSpecs.push_back({t, th, sizeMm, morphType, phase});
        }

        // Darmwand jetzt mit Divertikeln & Wandveraenderungen aufbauen
        buildColonWall();
        clearLesionBuffers();

        // Gruppe 0: Divertikel-Ostien (materialIndex 0)
        for (const auto& d : activeDiverticula) {
            appendDiverticulumOstium(d.t0, d.th0, d.ostiumR);
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(d.t0, d.th0, &inNorm);
            float divMm = std::round((d.ostiumR * 20.0f) * 10.0f) / 10.0f;
            anchors.push_back({0, d.t0, d.th0, divMm, 0, 0, wp, inNorm});
        }
        lesionDiverticulaIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 1: Einzelpolypen + Polypenrasen (materialIndex 1)
        for (const auto& p : polypSpecs) {
            if (p.morphType == 1) {
                appendPedunculatedPolyp(p.t, p.theta, p.sizeMm, p.phase);
            } else {
                appendSessileAdenomaPolyp(p.t, p.theta, p.sizeMm, p.phase);
            }
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(p.t, p.theta, &inNorm);
            anchors.push_back({0, p.t, p.theta, p.sizeMm, p.morphType, 1, wp, inNorm});
        }
        appendPolypCarpet(carpetT, carpetTheta, carpetSeed);
        {
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(carpetT, carpetTheta, &inNorm);
            anchors.push_back({0, carpetT, carpetTheta, carpetSizeMm, 0, 5, wp, inNorm});
        }
        lesionPolypIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 2: Lokalisierte Karzinome (Rektumkarzinom oder umschriebenes Kolonkarzinom, materialIndex 2)
        if (carcinomaVariant == 0) {
            appendRectalCarcinoma(rectalCarcinomaT, rectalCarcinomaTheta);
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(rectalCarcinomaT, rectalCarcinomaTheta, &inNorm);
            anchors.push_back({0, rectalCarcinomaT, rectalCarcinomaTheta, chosenCarcSizeMm, 0, 3, wp, inNorm});
        } else if (carcinomaVariant == 1) {
            appendCarcinomaMass(carcinomaT, carcinomaTheta);
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(carcinomaT, carcinomaTheta, &inNorm);
            anchors.push_back({0, carcinomaT, carcinomaTheta, chosenCarcSizeMm, 0, 2, wp, inNorm});
        }
        lesionCarcinomaIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 3: Subtotal stenosierendes Karzinom (360° zirkulaer, materialIndex 3)
        if (carcinomaVariant == 2) {
            appendStenosingCarcinoma(stenosingT, stenosingTheta);
            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(stenosingT, stenosingTheta, &inNorm);
            anchors.push_back({0, stenosingT, stenosingTheta, chosenCarcSizeMm, 0, 4, wp, inNorm});
        }

        // Alle Befunde anatomisch von Rektum (t=0) bis Ileum (t=1) sortieren und durchnummerieren
        std::sort(anchors.begin(), anchors.end(), [](const PathologyAnchor& a, const PathologyAnchor& b) {
            return a.t < b.t;
        });
        for (size_t i = 0; i < anchors.size(); ++i) {
            anchors[i].id = static_cast<int>(i + 1);
        }

        lesionNormals.resize(lesionPositions.size(), 0.0f);
        recomputeMeshNormals(lesionPositions, lesionNormals, lesionIndices);
    }

    Frame evalFrameAt(float t) const {
        float scaled = std::clamp(t, 0.0f, 1.0f) * (RINGS - 1);
        int i0 = static_cast<int>(scaled);
        int i1 = std::min(RINGS - 1, i0 + 1);
        float frac = scaled - i0;

        const Frame& f0 = frames[i0];
        const Frame& f1 = frames[i1];

        Frame out;
        out.pos = f0.pos * (1.0f - frac) + f1.pos * frac;
        out.tangent = normalize(f0.tangent * (1.0f - frac) + f1.tangent * frac);
        Vec3 rawN = normalize(f0.normal * (1.0f - frac) + f1.normal * frac);
        out.binormal = normalize(cross(out.tangent, rawN));
        out.normal = cross(out.binormal, out.tangent);
        return out;
    }

    float evalWallRadius(float t, float theta, Vec3& outColor) const {
        Frame f = evalFrameAt(t);
        Vec3 radial = f.normal * std::cos(theta) + f.binormal * std::sin(theta);
        Vec3 samplePos = f.pos + radial * 2.2f;

        float ileumBlend = smoothstep(0.895f, 0.930f, t);
        float colonBlend = 1.0f - ileumBlend;
        float bauhinLip = std::exp(-std::pow((t - 0.908f) / 0.011f, 2.0f));

        float sigmaHypertrophy = (!activeDiverticula.empty())
            ? (smoothstep(0.145f, 0.175f, t) * (1.0f - smoothstep(0.285f, 0.315f, t)))
            : 0.0f;

        float macroNoise = fbm3D(samplePos * 0.28f, 3);
        float colonBaseR = 2.24f + 0.36f * std::min(t, 0.89f) - 0.14f * sigmaHypertrophy + 0.15f * macroNoise;
        float ileumBaseR = 1.48f + 0.08f * macroNoise;

        float baseR = std::lerp(colonBaseR, ileumBaseR, ileumBlend) - 0.36f * bauhinLip;

        // Kolon-Taenien (3 Laengsmuskelbaender) und ausgepraegte Plicae semilunares (Haustrenfaeltelung)
        float taeniaeAngle = 3.0f * theta + 0.45f * std::sin(t * 16.0f) + 0.55f * macroNoise;
        float taeniae = colonBlend * 0.16f * std::cos(taeniaeAngle);

        float phaseWarp = 2.45f * fbm3D(samplePos * 0.36f + Vec3{11.3f, 4.7f, 8.1f}, 3);
        float foldAmpNoise = 0.90f + 0.44f * fbm3D(samplePos * 0.48f + Vec3{3.1f, 17.2f, 5.4f}, 2);
        float foldSharpness = std::clamp(2.55f + 0.65f * noise3D(samplePos * 0.42f), 2.0f, 3.4f);

        float interTaeniaeMask = 0.58f + 0.42f * std::cos(taeniaeAngle);
        float haustraPhase = t * 162.0f + phaseWarp;
        float haustraWave = std::sin(haustraPhase);
        float haustraCrest = std::pow(std::max(0.0f, haustraWave), foldSharpness);
        float haustraPouch = std::pow(std::max(0.0f, -haustraWave), 1.6f);

        float haustraDepth = 0.36f + 0.11f * sigmaHypertrophy;
        float haustraFold = colonBlend * (
            -haustraDepth * std::max(0.30f, foldAmpNoise) * interTaeniaeMask * haustraCrest
            + 0.11f * interTaeniaeMask * haustraPouch
        );

        float mesoNoise = fbm3D(samplePos * 1.35f + Vec3{21.0f, 9.0f, 3.0f}, 2);
        float microNoise = noise3D(samplePos * 3.20f + Vec3{5.0f, 27.0f, 14.0f});

        float secondaryWave = std::sin(t * 365.0f + phaseWarp * 1.35f + 0.85f * mesoNoise);
        float secondaryFold = colonBlend * (-0.062f * (0.45f + 0.55f * interTaeniaeMask) *
                              std::pow(std::max(0.0f, secondaryWave), 2.1f));

        // Terminales Ileum: feine Kerckring-Falten (Plicae circulares) + samtiges Zottenrelief + Peyer-Follikel
        float kerckringWave = std::sin(t * 520.0f + phaseWarp * 0.65f);
        float kerckringFold = ileumBlend * (-0.12f * std::pow(std::max(0.0f, kerckringWave), 2.2f));
        float villiNoise = fbm3D(samplePos * 4.8f + Vec3{7.0f, 19.0f, 2.0f}, 3);
        float peyerNodules = ileumBlend * 0.055f * std::max(0.0f, ridgedFbm3D(samplePos * 2.4f, 2) - 0.42f);

        float reliefScale = 1.0f;
        float r = baseR + taeniae + haustraFold + secondaryFold + kerckringFold - peyerNodules;

        // Schleimhautfarbe mit plastischer Tiefenschattierung in den Haustrentaeler-Furchen
        float vasc = colonBlend * 0.036f * std::sin(theta * 14.0f + t * 90.0f + mesoNoise * 2.5f) *
                     std::cos(theta * 7.0f - t * 40.0f);
        float sulcusShadow = colonBlend * (
            haustraPouch * (0.14f + 0.04f * foldAmpNoise) * interTaeniaeMask +
            std::max(0.0f, -secondaryWave) * 0.045f
        ) + ileumBlend * std::max(0.0f, -kerckringWave) * 0.075f;
        float crestHighlight = colonBlend * haustraCrest * interTaeniaeMask * 0.055f;
        float toneJitter = 0.035f * mesoNoise + 0.015f * microNoise;

        Vec3 colonCol = {
            std::clamp(0.92f - sulcusShadow * 0.85f + crestHighlight + vasc + toneJitter, 0.45f, 1.0f),
            std::clamp(0.56f - sulcusShadow * 1.25f + crestHighlight * 0.85f - vasc * 0.35f + toneJitter * 0.55f, 0.22f, 0.85f),
            std::clamp(0.54f - sulcusShadow * 1.20f + crestHighlight * 0.85f - vasc * 0.35f + toneJitter * 0.50f, 0.22f, 0.85f)
        };

        float follicleHighlight = std::clamp(peyerNodules * 2.8f, 0.0f, 0.14f);
        Vec3 ileumCol = {
            0.93f - sulcusShadow + 0.04f * villiNoise + follicleHighlight * 0.4f,
            0.64f - sulcusShadow * 1.05f + 0.035f * villiNoise + follicleHighlight * 0.8f,
            0.55f - sulcusShadow * 1.05f + 0.025f * villiNoise + follicleHighlight * 0.7f
        };

        outColor = colonCol * colonBlend + ileumCol * ileumBlend;

        if (bauhinLip > 0.05f) {
            Vec3 valveCol = {0.95f, 0.76f, 0.58f};
            outColor = outColor * (1.0f - 0.35f * bauhinLip) + valveCol * (0.35f * bauhinLip);
        }

        // Aktive Divertikel-Wandtaschen
        for (const auto& d : activeDiverticula) {
            float dt = (t - d.t0) / d.tRad;
            float dth = angularDiff(theta, d.th0) / d.thRad;
            float warp = 1.0f + 0.14f * fbm3D(samplePos * 1.9f, 2);
            float dist2 = (dt * dt + dth * dth) * warp;
            if (dist2 < 1.65f) {
                float pouch = std::exp(-dist2 * 2.35f);
                r += d.depth * pouch;
                reliefScale *= (1.0f - 0.72f * pouch);
                outColor.x *= (1.0f - 0.56f * pouch);
                outColor.y *= (1.0f - 0.62f * pouch);
                outColor.z *= (1.0f - 0.62f * pouch);
            }
        }

        // Leichte Wandvorwoelbung unter dem Rektumkarzinom
        if (hasRectalCarcinomaWall) {
            float dt = (t - rectalCarcinomaT) / 0.020f;
            float dth = angularDiff(theta, rectalCarcinomaTheta) / 0.62f;
            float dist2 = dt * dt + dth * dth;
            if (dist2 < 1.5f) {
                float sw = std::exp(-dist2 * 2.0f);
                r -= 0.16f * sw;
                outColor.x = outColor.x * (1.0f - 0.45f * sw) + 0.72f * (0.45f * sw);
                outColor.y = outColor.y * (1.0f - 0.45f * sw) + 0.30f * (0.45f * sw);
                outColor.z = outColor.z * (1.0f - 0.45f * sw) + 0.33f * (0.45f * sw);
            }
        }

        // Leichte Wandvorwoelbung unter dem umschriebenen Kolonkarzinom
        if (hasCarcinomaWall) {
            float dt = (t - carcinomaT) / 0.022f;
            float dth = angularDiff(theta, carcinomaTheta) / 0.54f;
            float dist2 = dt * dt + dth * dth;
            if (dist2 < 1.5f) {
                float baseSwelling = std::exp(-dist2 * 2.0f);
                r -= 0.16f * baseSwelling;
                outColor.x = outColor.x * (1.0f - 0.45f * baseSwelling) + 0.76f * (0.45f * baseSwelling);
                outColor.y = outColor.y * (1.0f - 0.45f * baseSwelling) + 0.34f * (0.45f * baseSwelling);
                outColor.z = outColor.z * (1.0f - 0.45f * baseSwelling) + 0.36f * (0.45f * baseSwelling);
            }
        }

        // Zirkulaere Wand-Konstriktion (Apple-Core) beim subtotal stenosierenden Karzinom
        if (hasStenosingWall) {
            float dt = (t - stenosingT) / 0.026f;
            float dist2 = dt * dt;
            if (dist2 < 2.2f) {
                float ringPinch = std::exp(-dist2 * 2.1f);
                float asym = 1.0f + 0.14f * std::cos(theta - stenosingTheta);
                r -= 0.78f * ringPinch * asym;
                reliefScale *= (1.0f - 0.65f * ringPinch);
                outColor.x = outColor.x * (1.0f - 0.48f * ringPinch) + 0.68f * (0.48f * ringPinch);
                outColor.y = outColor.y * (1.0f - 0.48f * ringPinch) + 0.24f * (0.48f * ringPinch);
                outColor.z = outColor.z * (1.0f - 0.48f * ringPinch) + 0.27f * (0.48f * ringPinch);
            }
        }

        r += reliefScale * (0.042f * mesoNoise + 0.015f * microNoise + ileumBlend * 0.028f * villiNoise);

        // Geschlossene Schleimhaut-Kuppeln an beiden Enden
        if (t < 0.012f) {
            float capFrac = t / 0.012f;
            r *= std::sin(capFrac * 1.5707963f);
        } else if (t > 0.972f) {
            float capFrac = (t - 0.972f) / 0.028f;
            r *= std::cos(std::clamp(capFrac, 0.0f, 1.0f) * 1.5707963f);
        }

        return std::max(0.0f, r);
    }

    static void recomputeMeshNormals(
        const std::vector<float>& pos,
        std::vector<float>& norm,
        const std::vector<uint32_t>& idx,
        int weldRings = 0,
        int weldStride = 0
    ) {
        std::fill(norm.begin(), norm.end(), 0.0f);
        for (size_t k = 0; k < idx.size(); k += 3) {
            uint32_t i0 = idx[k];
            uint32_t i1 = idx[k + 1];
            uint32_t i2 = idx[k + 2];

            Vec3 p0{pos[i0 * 3], pos[i0 * 3 + 1], pos[i0 * 3 + 2]};
            Vec3 p1{pos[i1 * 3], pos[i1 * 3 + 1], pos[i1 * 3 + 2]};
            Vec3 p2{pos[i2 * 3], pos[i2 * 3 + 1], pos[i2 * 3 + 2]};

            Vec3 fn = cross(p1 - p0, p2 - p0);
            for (uint32_t vIdx : {i0, i1, i2}) {
                norm[vIdx * 3 + 0] += fn.x;
                norm[vIdx * 3 + 1] += fn.y;
                norm[vIdx * 3 + 2] += fn.z;
            }
        }

        if (weldRings > 0 && weldStride > 1) {
            int seamCol = weldStride - 1;
            for (int i = 0; i < weldRings; ++i) {
                int i0 = (i * weldStride + 0) * 3;
                int i1 = (i * weldStride + seamCol) * 3;
                float nx = norm[i0 + 0] + norm[i1 + 0];
                float ny = norm[i0 + 1] + norm[i1 + 1];
                float nz = norm[i0 + 2] + norm[i1 + 2];
                norm[i0 + 0] = norm[i1 + 0] = nx;
                norm[i0 + 1] = norm[i1 + 1] = ny;
                norm[i0 + 2] = norm[i1 + 2] = nz;
            }
        }

        for (size_t v = 0; v < norm.size(); v += 3) {
            Vec3 n = normalize({norm[v], norm[v + 1], norm[v + 2]});
            norm[v] = n.x;
            norm[v + 1] = n.y;
            norm[v + 2] = n.z;
        }
    }

    void buildColonWall() {
        const int totalVerts = RINGS * STRIDE;
        positions.resize(totalVerts * 3);
        normals.resize(totalVerts * 3);
        colors.resize(totalVerts * 3);
        uvs.resize(totalVerts * 2);
        indices.clear();
        indices.reserve((RINGS - 1) * SEGS * 6);

        for (int i = 0; i < RINGS; ++i) {
            float t = static_cast<float>(i) / (RINGS - 1);
            const Frame& f = frames[i];

            for (int j = 0; j <= SEGS; ++j) {
                float vFrac = static_cast<float>(j) / SEGS;
                float theta = vFrac * 6.2831853f;
                Vec3 col;
                float r = evalWallRadius(t, theta, col);

                Vec3 radial = f.normal * std::cos(theta) + f.binormal * std::sin(theta);
                Vec3 p = f.pos + radial * r;

                int vIdx = i * STRIDE + j;
                positions[vIdx * 3 + 0] = p.x;
                positions[vIdx * 3 + 1] = p.y;
                positions[vIdx * 3 + 2] = p.z;

                colors[vIdx * 3 + 0] = col.x;
                colors[vIdx * 3 + 1] = col.y;
                colors[vIdx * 3 + 2] = col.z;

                uvs[vIdx * 2 + 0] = t;
                uvs[vIdx * 2 + 1] = vFrac;
            }
        }

        for (int i = 0; i < RINGS - 1; ++i) {
            for (int j = 0; j < SEGS; ++j) {
                uint32_t a = i * STRIDE + j;
                uint32_t b = (i + 1) * STRIDE + j;
                uint32_t c = (i + 1) * STRIDE + (j + 1);
                uint32_t d = i * STRIDE + (j + 1);

                indices.push_back(a);
                indices.push_back(b);
                indices.push_back(c);

                indices.push_back(a);
                indices.push_back(c);
                indices.push_back(d);
            }
        }

        recomputeMeshNormals(positions, normals, indices, RINGS, STRIDE);
    }

    Vec3 sampleSurfacePoint(float t, float theta, Vec3* outInwardNormal = nullptr) const {
        Frame f = evalFrameAt(t);
        Vec3 radial = f.normal * std::cos(theta) + f.binormal * std::sin(theta);
        Vec3 dummy;
        float r = evalWallRadius(t, theta, dummy);
        if (outInwardNormal) *outInwardNormal = radial * -1.0f;
        return f.pos + radial * r;
    }

    void makeLocalBasis(float t, float theta, Vec3& outCenter, Vec3& outUp, Vec3& outSide1, Vec3& outSide2) const {
        outCenter = sampleSurfacePoint(t, theta, &outUp);
        outUp = normalize(outUp);
        Vec3 ref = (std::abs(outUp.y) < 0.9f) ? Vec3{0.0f, 1.0f, 0.0f} : Vec3{1.0f, 0.0f, 0.0f};
        outSide1 = normalize(cross(outUp, ref));
        outSide2 = cross(outUp, outSide1);
    }

    void clearLesionBuffers() {
        lesionPositions.clear();
        lesionNormals.clear();
        lesionColors.clear();
        lesionUvs.clear();
        lesionIndices.clear();
        lesionDiverticulaIndexEnd = 0;
        lesionPolypIndexEnd = 0;
        lesionCarcinomaIndexEnd = 0;
        anchors.clear();
    }

    // --- LEHR-MODUS: 9 Stationen inkl. Rektumkarzinom, Polypenrasen & Subtotal stenosierendem Karzinom ---
    void buildTeachingLesions() {
        clearLesionBuffers();

        struct Def { int id; float t; float th; float sizeMm; int morph; int cat; };
        const Def defs[9] = {
            { 1, 0.068f, -0.35f, 26.0f, 0, 3 }, // Rektumkarzinom (8 cm)
            { 2, 0.130f,  0.00f,  0.0f, 0, 1 }, // Normale Darmschleimhaut (16 cm)
            { 3, 0.231f,  0.22f,  7.0f, 0, 0 }, // Ausgepraegte Sigmadivertikulose (28 cm)
            { 4, 0.365f,  0.40f,  4.5f, 0, 1 }, // Hyperplastischer Polyp (45 cm)
            { 5, 0.485f, -0.30f, 36.0f, 0, 5 }, // Polypenrasen (59 cm)
            { 6, 0.600f, -0.50f,  9.0f, 1, 1 }, // Kleiner gestielter Polyp (73 cm)
            { 7, 0.735f,  0.25f, 22.0f, 0, 2 }, // Umschriebenes Kolonkarzinom (90 cm)
            { 8, 0.835f,  0.15f, 38.0f, 0, 4 }, // Subtotal stenosierendes Kolonkarzinom (102 cm)
            { 9, 0.955f,  0.00f,  0.0f, 0, 1 }  // Terminales Ileum (117 cm)
        };
        for (const auto& d : defs) {
            Vec3 inNorm;
            Vec3 wp = (d.id == 9)
                ? evalFrameAt(0.985f).pos
                : sampleSurfacePoint(d.t, d.th, &inNorm);
            if (d.id == 9) inNorm = evalFrameAt(0.96f).tangent * -1.0f;
            anchors.push_back({d.id, d.t, d.th, d.sizeMm, d.morph, d.cat, wp, inNorm});
        }

        // Gruppe 0: Alle 12 Divertikel-Ostien im Sigma (materialIndex 0)
        for (const auto& d : kSigmoidDiverticula) {
            appendDiverticulumOstium(d.t0, d.th0, d.ostiumR);
        }
        lesionDiverticulaIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 1: Hyperplastischer Polyp, Polypenrasen & gestielter Polyp (materialIndex 1)
        appendHyperplasticPolyp(0.365f, 0.40f, 4.5f);
        appendPolypCarpet(0.485f, -0.30f, 0x51A7B3u);
        appendPedunculatedPolyp(0.600f, -0.50f, 9.0f, 0.15f);
        lesionPolypIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 2: Rektumkarzinom & Umschriebenes Kolonkarzinom (materialIndex 2)
        appendRectalCarcinoma(0.068f, -0.35f);
        appendCarcinomaMass(0.735f, 0.25f);
        lesionCarcinomaIndexEnd = static_cast<int>(lesionIndices.size());

        // Gruppe 3: Subtotal stenosierendes Kolonkarzinom (materialIndex 3)
        appendStenosingCarcinoma(0.835f, 0.15f);

        lesionNormals.resize(lesionPositions.size(), 0.0f);
        recomputeMeshNormals(lesionPositions, lesionNormals, lesionIndices);
    }

    // --- SUCH-MODUS: Zufällige Polypen im Dickdarm (t = 0.12 .. 0.85) ---
    void buildRandomSearchPolyps(uint32_t seed) {
        clearLesionBuffers();
        Rng rng(seed);

        const int count = 5 + static_cast<int>(rng.nextU32() % 3u);
        const float tMin = 0.12f;
        const float tMax = 0.85f;
        const float slotSpan = (tMax - tMin) / static_cast<float>(count);

        for (int i = 0; i < count; ++i) {
            float slotStart = tMin + i * slotSpan;
            float t = rng.range(slotStart + slotSpan * 0.16f, slotStart + slotSpan * 0.84f);
            float theta = rng.range(-3.14159f, 3.14159f);
            float sizeMm = std::round(rng.range(4.5f, 15.5f) * 10.0f) / 10.0f;

            int morphType = (sizeMm >= 8.5f && rng.nextFloat() > 0.25f) ? 1 : 0;

            Vec3 inNorm;
            Vec3 wp = sampleSurfacePoint(t, theta, &inNorm);
            anchors.push_back({i + 1, t, theta, sizeMm, morphType, 1, wp, inNorm});

            if (morphType == 1) {
                appendPedunculatedPolyp(t, theta, sizeMm, rng.range(-0.22f, 0.22f));
            } else {
                appendSessileAdenomaPolyp(t, theta, sizeMm, rng.range(0.0f, 6.28f));
            }
        }

        lesionDiverticulaIndexEnd = 0;
        lesionPolypIndexEnd = static_cast<int>(lesionIndices.size());
        lesionCarcinomaIndexEnd = lesionPolypIndexEnd;

        lesionNormals.resize(lesionPositions.size(), 0.0f);
        recomputeMeshNormals(lesionPositions, lesionNormals, lesionIndices);
    }

    // --- POLYPENRASEN: Beetfoermige Ansammlung zahlreicher dicht stehender Polypen ---
    void appendPolypCarpet(float t0, float th0, uint32_t seed) {
        Rng rng(seed);
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);

        // 1. Leicht erhabenes, hyperaemisches Schleimhaut-Beet als Basis
        {
            Vec3 baseC = center - up * 0.03f;
            const int RINGS_B = 18;
            const int SEGS_B = 36;
            uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

            for (int i = 0; i <= RINGS_B; ++i) {
                float v = static_cast<float>(i) / RINGS_B;
                for (int j = 0; j <= SEGS_B; ++j) {
                    float uFrac = static_cast<float>(j) / SEGS_B;
                    float u = uFrac * 6.2831853f;
                    Vec3 dir = side1 * std::cos(u) + side2 * std::sin(u);
                    float oval = 1.0f + 0.22f * std::cos(u * 2.0f + 0.5f);
                    Vec3 probe = baseC + dir * (v * 1.15f);
                    float warp = 1.0f + 0.14f * fbm3D(probe * 3.1f, 2);
                    float rad = v * 1.12f * oval * warp;

                    float plateau = (1.0f - smoothstep(0.55f, 1.0f, v)) * 0.11f;
                    float nod = 0.03f * ridgedFbm3D(probe * 6.5f, 2) * (1.0f - smoothstep(0.70f, 1.0f, v));
                    Vec3 pos = baseC + dir * rad + up * (plateau + nod);

                    lesionPositions.push_back(pos.x);
                    lesionPositions.push_back(pos.y);
                    lesionPositions.push_back(pos.z);

                    float edgeFade = smoothstep(0.72f, 1.0f, v);
                    lesionColors.push_back(std::lerp(0.87f, 0.91f, edgeFade));
                    lesionColors.push_back(std::lerp(0.42f, 0.56f, edgeFade));
                    lesionColors.push_back(std::lerp(0.43f, 0.54f, edgeFade));

                    float rUv = 0.48f * v;
                    lesionUvs.push_back(0.5f + rUv * std::cos(u));
                    lesionUvs.push_back(0.5f + rUv * std::sin(u));
                }
            }

            int stride = SEGS_B + 1;
            for (int i = 0; i < RINGS_B; ++i) {
                for (int j = 0; j < SEGS_B; ++j) {
                    uint32_t a = baseVertex + i * stride + j;
                    uint32_t b = baseVertex + (i + 1) * stride + j;
                    uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                    uint32_t d = baseVertex + i * stride + (j + 1);
                    lesionIndices.push_back(a);
                    lesionIndices.push_back(b);
                    lesionIndices.push_back(c);
                    lesionIndices.push_back(a);
                    lesionIndices.push_back(c);
                    lesionIndices.push_back(d);
                }
            }
        }

        // 2. 16 dicht stehende einzelne Polypen (sessile Knospen & kleine gestielte Polypen)
        const int count = 16;
        const float goldenAngle = 2.3999632f;
        for (int k = 0; k < count; ++k) {
            float frac = (static_cast<float>(k) + 0.35f) / static_cast<float>(count);
            float rNorm = std::sqrt(frac) * 0.82f;
            float ang = k * goldenAngle + rng.range(-0.22f, 0.22f);

            float dtLocal = rNorm * std::cos(ang) * 0.017f;
            float dthLocal = rNorm * std::sin(ang) * 0.46f;
            float pt = std::clamp(t0 + dtLocal, 0.02f, 0.96f);
            float pth = th0 + dthLocal;

            float diamMm = (k < 4) ? rng.range(5.8f, 7.6f) : rng.range(3.2f, 5.8f);
            if (k == 1 || k == 3) {
                appendPedunculatedPolyp(pt, pth, diamMm, rng.range(-0.18f, 0.18f));
            } else {
                appendSessileAdenomaPolyp(pt, pth, diamMm, rng.range(0.0f, 6.28f));
            }
        }
    }

    void appendPedunculatedPolyp(float t0, float th0, float headDiamMm, float bendPhase) {
        Vec3 rawBase, up, side1, side2;
        makeLocalBasis(t0, th0, rawBase, up, side1, side2);
        Vec3 base = rawBase - up * 0.04f;

        float headR = std::clamp(headDiamMm / 20.0f, 0.16f, 0.82f);
        float totalH = headR * 2.55f + 0.20f;

        const int STACKS = 32;
        const int SLICES = 34;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= STACKS; ++i) {
            float v = static_cast<float>(i) / STACKS;
            float height = v * totalH;

            float profileR = 0.0f;
            float stalkR = std::max(0.09f, headR * 0.34f);
            if (v < 0.44f) {
                float sv = v / 0.44f;
                profileR = (stalkR * 1.45f) - (stalkR * 0.55f) * std::sin(sv * 3.14159f);
            } else {
                float hv = (v - 0.44f) / 0.56f;
                float angle = (hv - 0.5f) * 3.14159f;
                profileR = (stalkR * 0.90f) + (headR * 0.88f) * std::cos(angle);
                if (hv > 0.96f) profileR *= (1.0f - hv) / 0.04f;
            }

            Vec3 bend = side1 * (bendPhase * v * v) + side2 * (0.04f * std::sin(v * 3.14159f));

            for (int j = 0; j <= SLICES; ++j) {
                float uFrac = static_cast<float>(j) / SLICES;
                float u = uFrac * 6.2831853f;

                Vec3 radial = side1 * std::cos(u) + side2 * std::sin(u);
                Vec3 rawPos = base + up * height + bend + radial * profileR;

                float headMask = smoothstep(0.42f, 0.56f, v);
                float gyrus = ridgedFbm3D(rawPos * 6.8f, 3);
                float macroLobe = fbm3D(rawPos * 3.6f, 2);
                float r = profileR * (1.0f + headMask * (0.14f * macroLobe + 0.13f * (gyrus - 0.45f)));

                Vec3 pos = base + up * height + bend + radial * r;
                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float stalkVessel = (1.0f - headMask) * 0.045f * std::sin(u * 6.0f + v * 4.0f);
                float grooveShade = headMask * (0.5f - gyrus) * 0.24f;

                Vec3 stalkCol = {0.91f + stalkVessel, 0.56f - stalkVessel * 0.5f, 0.54f - stalkVessel * 0.5f};
                Vec3 headCol  = {
                    std::clamp(0.84f - grooveShade, 0.45f, 0.96f),
                    std::clamp(0.28f - grooveShade * 0.8f, 0.10f, 0.55f),
                    std::clamp(0.31f - grooveShade * 0.7f, 0.12f, 0.55f)
                };

                lesionColors.push_back(stalkCol.x * (1.0f - headMask) + headCol.x * headMask);
                lesionColors.push_back(stalkCol.y * (1.0f - headMask) + headCol.y * headMask);
                lesionColors.push_back(stalkCol.z * (1.0f - headMask) + headCol.z * headMask);

                lesionUvs.push_back(uFrac * 2.0f);
                lesionUvs.push_back(v * 2.0f);
            }
        }

        int stride = SLICES + 1;
        for (int i = 0; i < STACKS; ++i) {
            for (int j = 0; j < SLICES; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(d);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(b);
            }
        }
    }

    void appendSessileAdenomaPolyp(float t0, float th0, float diamMm, float rotPhase) {
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);
        center = center - up * 0.03f;

        float baseR = std::clamp(diamMm / 20.0f, 0.14f, 0.65f);
        float domeH = baseR * 0.92f;

        const int STACKS = 20;
        const int SLICES = 28;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= STACKS; ++i) {
            float v = static_cast<float>(i) / STACKS;
            float angle = v * (3.14159265f * 0.5f);
            float rad = baseR * std::cos(angle);
            float h = domeH * std::sin(angle);

            for (int j = 0; j <= SLICES; ++j) {
                float uFrac = static_cast<float>(j) / SLICES;
                float u = uFrac * 6.2831853f;
                Vec3 dir = side1 * std::cos(u + rotPhase) + side2 * std::sin(u + rotPhase);
                Vec3 raw = center + dir * rad + up * h;

                float lobe = 0.022f * ridgedFbm3D(raw * 6.5f, 3) + 0.014f * fbm3D(raw * 4.0f, 2);
                Vec3 pos = center + dir * (rad + lobe) + up * (h + lobe * 0.8f);

                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float tint = smoothstep(0.08f, 0.72f, v);
                lesionColors.push_back(std::lerp(0.91f, 0.86f, tint));
                lesionColors.push_back(std::lerp(0.56f, 0.34f, tint));
                lesionColors.push_back(std::lerp(0.54f, 0.36f, tint));

                float rUv = 0.48f * (1.0f - v);
                lesionUvs.push_back(0.5f + rUv * std::cos(u));
                lesionUvs.push_back(0.5f + rUv * std::sin(u));
            }
        }

        int stride = SLICES + 1;
        for (int i = 0; i < STACKS; ++i) {
            for (int j = 0; j < SLICES; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(d);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(b);
            }
        }
    }

    void appendDiverticulumOstium(float t0, float th0, float outerR) {
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);

        const int RINGS_D = 16;
        const int SEGS_D = 32;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= RINGS_D; ++i) {
            float v = static_cast<float>(i) / RINGS_D;
            float rad = std::lerp(outerR * 0.24f, outerR * 1.22f, v);

            float collar = std::exp(-std::pow((v - 0.46f) / 0.23f, 2.0f)) * 0.15f;
            float funnel = (1.0f - smoothstep(0.0f, 0.44f, v)) * -0.40f;
            float edgeTaper = smoothstep(0.75f, 1.0f, v) * -0.05f;

            for (int j = 0; j <= SEGS_D; ++j) {
                float uFrac = static_cast<float>(j) / SEGS_D;
                float u = uFrac * 6.2831853f;
                Vec3 dir = side1 * std::cos(u) + side2 * std::sin(u);
                Vec3 raw = center + dir * rad;

                float radialPleat = 0.020f * std::sin(u * 9.0f + noise3D(raw * 4.0f) * 2.0f) *
                                    std::sin(v * 3.14159f);
                float h = collar + funnel + edgeTaper + radialPleat;
                Vec3 pos = raw + up * h;

                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float depthDark = smoothstep(0.0f, 0.55f, v);
                float rimTint = std::exp(-std::pow((v - 0.46f) / 0.22f, 2.0f)) * 0.08f;
                lesionColors.push_back((0.28f + 0.62f * depthDark) + rimTint);
                lesionColors.push_back((0.12f + 0.43f * depthDark) - rimTint * 0.4f);
                lesionColors.push_back((0.13f + 0.40f * depthDark) - rimTint * 0.4f);

                float rUv = 0.48f * v;
                lesionUvs.push_back(0.5f + rUv * std::cos(u));
                lesionUvs.push_back(0.5f + rUv * std::sin(u));
            }
        }

        int stride = SEGS_D + 1;
        for (int i = 0; i < RINGS_D; ++i) {
            for (int j = 0; j < SEGS_D; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(b);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(d);
            }
        }
    }

    void appendHyperplasticPolyp(float t0, float th0, float diamMm) {
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);
        center = center - up * 0.03f;

        float baseR = diamMm / 20.0f;
        const int STACKS = 24;
        const int SLICES = 32;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= STACKS; ++i) {
            float v = static_cast<float>(i) / STACKS;
            float angle = v * (3.14159265f * 0.5f);
            float baseRad = baseR * std::cos(angle);
            float baseH = (baseR * 1.05f) * std::sin(angle);

            for (int j = 0; j <= SLICES; ++j) {
                float uFrac = static_cast<float>(j) / SLICES;
                float u = uFrac * 6.2831853f;
                Vec3 dir = side1 * std::cos(u) + side2 * std::sin(u);
                Vec3 raw = center + dir * baseRad + up * baseH;

                float serration = 0.012f * std::sin(u * 10.0f) * std::sin(v * 3.14159f) +
                                  0.015f * fbm3D(raw * 9.0f, 2);
                Vec3 pos = center + dir * (baseRad + serration) + up * (baseH + serration * 0.7f);

                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float paleMix = smoothstep(0.10f, 0.75f, v);
                lesionColors.push_back(std::lerp(0.91f, 0.97f, paleMix));
                lesionColors.push_back(std::lerp(0.56f, 0.84f, paleMix));
                lesionColors.push_back(std::lerp(0.54f, 0.83f, paleMix));

                float rUv = 0.48f * (1.0f - v);
                lesionUvs.push_back(0.5f + rUv * std::cos(u));
                lesionUvs.push_back(0.5f + rUv * std::sin(u));
            }
        }

        int stride = SLICES + 1;
        for (int i = 0; i < STACKS; ++i) {
            for (int j = 0; j < SLICES; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(d);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(b);
            }
        }
    }

    // --- REKTUMKARZINOM: Exophytisch-blumenkohlartiger, zentral ulzerierter Rektumtumor ---
    void appendRectalCarcinoma(float t0, float th0) {
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);
        center = center - up * 0.05f;

        const int RINGS_R = 46;
        const int SEGS_R = 56;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= RINGS_R; ++i) {
            float v = static_cast<float>(i) / RINGS_R;

            for (int j = 0; j <= SEGS_R; ++j) {
                float uFrac = static_cast<float>(j) / SEGS_R;
                float u = uFrac * 6.2831853f;
                Vec3 dir = side1 * std::cos(u) + side2 * std::sin(u);

                // Blumenkohlartig gelappte Kontur
                float lobule = 1.0f + 0.24f * std::cos(u * 3.0f + 0.7f) + 0.11f * std::sin(u * 5.0f);
                Vec3 probe = center + dir * (v * 1.38f);
                float borderWarp = 1.0f + 0.18f * fbm3D(probe * 2.8f, 3);
                float rad = v * 1.32f * lobule * borderWarp;

                // Kraterfoermiger Randwall mit tiefem zentralem Ulkus und exophytischen Knoten
                float wallPeak = std::exp(-std::pow((v - 0.50f) / 0.26f, 2.0f));
                float craterFloor = (1.0f - smoothstep(0.18f, 0.44f, v)) * 0.34f;
                float cauliflower = 0.84f + 0.50f * ridgedFbm3D(probe * 5.4f, 3) +
                                    0.18f * std::sin(u * 9.0f + v * 14.0f);

                float height = (0.92f * wallPeak * cauliflower) + craterFloor;
                if (v > 0.84f) {
                    height *= (1.0f - smoothstep(0.84f, 1.0f, v));
                }

                Vec3 pos = center + dir * rad + up * height;
                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float ulcerMask = 1.0f - smoothstep(0.18f, 0.42f, v);
                float edgeMask = smoothstep(0.76f, 1.0f, v);
                float microSpot = fbm3D(probe * 8.5f, 2);

                Vec3 tumorCol = {
                    std::clamp(0.62f + 0.11f * microSpot, 0.36f, 0.84f),
                    std::clamp(0.13f + 0.05f * microSpot, 0.06f, 0.28f),
                    std::clamp(0.17f + 0.05f * microSpot, 0.08f, 0.32f)
                };
                Vec3 ulcerCol = {
                    std::clamp(0.86f + 0.07f * microSpot, 0.66f, 0.95f),
                    std::clamp(0.73f + 0.08f * microSpot, 0.52f, 0.86f),
                    std::clamp(0.45f + 0.08f * microSpot, 0.28f, 0.62f)
                };
                Vec3 mucosaCol = {0.90f, 0.55f, 0.53f};

                Vec3 c = tumorCol * (1.0f - ulcerMask) + ulcerCol * ulcerMask;
                c = c * (1.0f - edgeMask) + mucosaCol * edgeMask;

                lesionColors.push_back(c.x);
                lesionColors.push_back(c.y);
                lesionColors.push_back(c.z);

                float rUv = 0.48f * v;
                lesionUvs.push_back(0.5f + rUv * std::cos(u));
                lesionUvs.push_back(0.5f + rUv * std::sin(u));
            }
        }

        int stride = SEGS_R + 1;
        for (int i = 0; i < RINGS_R; ++i) {
            for (int j = 0; j < SEGS_R; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(b);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(d);
            }
        }
    }

    void appendCarcinomaMass(float t0, float th0) {
        Vec3 center, up, side1, side2;
        makeLocalBasis(t0, th0, center, up, side1, side2);
        center = center - up * 0.05f;

        const int RINGS_C = 44;
        const int SEGS_C = 52;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= RINGS_C; ++i) {
            float v = static_cast<float>(i) / RINGS_C;

            for (int j = 0; j <= SEGS_C; ++j) {
                float uFrac = static_cast<float>(j) / SEGS_C;
                float u = uFrac * 6.2831853f;
                Vec3 dir = side1 * std::cos(u) + side2 * std::sin(u);

                float ovalScale = 1.0f + 0.18f * std::cos(u * 2.0f + 0.4f);
                Vec3 probe = center + dir * (v * 1.15f);
                float borderWarp = 1.0f + 0.16f * fbm3D(probe * 2.6f, 3);
                float rad = v * 1.14f * ovalScale * borderWarp;

                float wallPeak = std::exp(-std::pow((v - 0.56f) / 0.24f, 2.0f));
                float centerFill = (1.0f - smoothstep(0.28f, 0.55f, v)) * 0.34f;
                float nodularity = 0.78f + 0.42f * ridgedFbm3D(probe * 4.8f, 3) +
                                   0.14f * std::sin(u * 7.0f + v * 12.0f);

                float height = (0.64f * wallPeak * nodularity) + centerFill;
                if (v > 0.85f) {
                    height *= (1.0f - smoothstep(0.85f, 1.0f, v));
                }

                Vec3 pos = center + dir * rad + up * height;
                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float ulcerMask = 1.0f - smoothstep(0.24f, 0.48f, v);
                float edgeMask = smoothstep(0.76f, 1.0f, v);
                float microSpot = fbm3D(probe * 8.5f, 2);

                Vec3 tumorCol = {
                    std::clamp(0.66f + 0.10f * microSpot, 0.40f, 0.85f),
                    std::clamp(0.15f + 0.05f * microSpot, 0.08f, 0.30f),
                    std::clamp(0.19f + 0.05f * microSpot, 0.10f, 0.34f)
                };
                Vec3 ulcerCol = {
                    std::clamp(0.84f + 0.08f * microSpot, 0.65f, 0.94f),
                    std::clamp(0.71f + 0.09f * microSpot, 0.50f, 0.84f),
                    std::clamp(0.46f + 0.08f * microSpot, 0.30f, 0.62f)
                };
                Vec3 mucosaCol = {0.90f, 0.55f, 0.53f};

                Vec3 c = tumorCol * (1.0f - ulcerMask) + ulcerCol * ulcerMask;
                c = c * (1.0f - edgeMask) + mucosaCol * edgeMask;

                lesionColors.push_back(c.x);
                lesionColors.push_back(c.y);
                lesionColors.push_back(c.z);

                float rUv = 0.48f * v;
                lesionUvs.push_back(0.5f + rUv * std::cos(u));
                lesionUvs.push_back(0.5f + rUv * std::sin(u));
            }
        }

        int stride = SEGS_C + 1;
        for (int i = 0; i < RINGS_C; ++i) {
            for (int j = 0; j < SEGS_C; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(b);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(d);
            }
        }
    }

    // --- SUBTOTAL STENOSIERENDES KARZINOM: Zirkulaerer, hochgradig stenosierender Tumorring ---
    void appendStenosingCarcinoma(float t0, float th0) {
        const int RINGS_S = 46;
        const int SEGS_S = 64;
        const float halfSpan = 0.030f;
        uint32_t baseVertex = static_cast<uint32_t>(lesionPositions.size() / 3);

        for (int i = 0; i <= RINGS_S; ++i) {
            float v = static_cast<float>(i) / RINGS_S; // 0 = distal, 1 = proximal
            float t = std::clamp(t0 - halfSpan + v * (2.0f * halfSpan), 0.01f, 0.97f);
            Frame f = evalFrameAt(t);

            // Axiale Huellkurve: sanfter Einstieg an den Raendern, enge Tumor-Taillierung in der Mitte
            float edgeProfile = std::sin(v * 3.14159265f);
            float stenosisMask = std::pow(edgeProfile, 0.72f);

            // Leichte Exzentrik des Restlumens (typisch fuer asymmetrisch wachsende Karzinome)
            Vec3 biasDir = f.normal * std::cos(th0) + f.binormal * std::sin(th0);
            Vec3 lumenShift = biasDir * (-0.16f * stenosisMask);

            for (int j = 0; j <= SEGS_S; ++j) {
                float uFrac = static_cast<float>(j) / SEGS_S;
                float u = uFrac * 6.2831853f;
                Vec3 radial = f.normal * std::cos(u) + f.binormal * std::sin(u);
                Vec3 dummyCol;
                float wallR = evalWallRadius(t, u, dummyCol);

                Vec3 samplePos = f.pos + radial * 1.1f;
                float lobe = ridgedFbm3D(samplePos * 4.5f, 3);
                float ulcerGroove = fbm3D(samplePos * 7.5f, 2);

                // Minimaler Restlumen-Radius ~0.68..0.82 (Kamera auf Mittellinie passiert sicher)
                float targetStenosisR = 0.70f + 0.14f * lobe + 0.06f * std::sin(u * 5.0f + v * 9.0f);
                float r = std::lerp(wallR + 0.05f, targetStenosisR, stenosisMask);

                Vec3 pos = f.pos + lumenShift + radial * r;
                lesionPositions.push_back(pos.x);
                lesionPositions.push_back(pos.y);
                lesionPositions.push_back(pos.z);

                float edgeFade = 1.0f - smoothstep(0.08f, 0.24f, edgeProfile);
                float fibrinMask = smoothstep(0.55f, 0.85f, lobe) * stenosisMask;

                Vec3 tumorCol = {
                    std::clamp(0.58f + 0.12f * ulcerGroove, 0.35f, 0.82f),
                    std::clamp(0.12f + 0.05f * ulcerGroove, 0.06f, 0.26f),
                    std::clamp(0.16f + 0.05f * ulcerGroove, 0.08f, 0.30f)
                };
                Vec3 fibrinCol = {0.84f, 0.70f, 0.44f};
                Vec3 mucosaCol = {0.90f, 0.55f, 0.53f};

                Vec3 c = tumorCol * (1.0f - 0.55f * fibrinMask) + fibrinCol * (0.55f * fibrinMask);
                c = c * (1.0f - edgeFade) + mucosaCol * edgeFade;

                lesionColors.push_back(c.x);
                lesionColors.push_back(c.y);
                lesionColors.push_back(c.z);

                lesionUvs.push_back(uFrac * 3.0f);
                lesionUvs.push_back(v * 2.0f);
            }
        }

        // Nach innen ins Restlumen gerichtete Normalen: (a, b, c), (a, c, d)
        int stride = SEGS_S + 1;
        for (int i = 0; i < RINGS_S; ++i) {
            for (int j = 0; j < SEGS_S; ++j) {
                uint32_t a = baseVertex + i * stride + j;
                uint32_t b = baseVertex + (i + 1) * stride + j;
                uint32_t c = baseVertex + (i + 1) * stride + (j + 1);
                uint32_t d = baseVertex + i * stride + (j + 1);

                lesionIndices.push_back(a);
                lesionIndices.push_back(b);
                lesionIndices.push_back(c);

                lesionIndices.push_back(a);
                lesionIndices.push_back(c);
                lesionIndices.push_back(d);
            }
        }
    }
};

ColonEngine g_engine;

} // namespace

// --- C-ABI für WebAssembly ---
EXPORT void build_teaching_mode() { g_engine.buildTeachingMode(); }
EXPORT void build_search_mode(uint32_t seed) { g_engine.buildSearchMode(seed); }
EXPORT void build_findings_mode(uint32_t seed) { g_engine.buildFindingsMode(seed); }

EXPORT int get_wall_vertex_count() { return static_cast<int>(g_engine.positions.size() / 3); }
EXPORT int get_wall_index_count()  { return static_cast<int>(g_engine.indices.size()); }
EXPORT float* get_wall_positions() { return g_engine.positions.data(); }
EXPORT float* get_wall_normals()   { return g_engine.normals.data(); }
EXPORT float* get_wall_colors()    { return g_engine.colors.data(); }
EXPORT float* get_wall_uvs()       { return g_engine.uvs.data(); }
EXPORT uint32_t* get_wall_indices(){ return g_engine.indices.data(); }

EXPORT int get_lesion_vertex_count() { return static_cast<int>(g_engine.lesionPositions.size() / 3); }
EXPORT int get_lesion_index_count()  { return static_cast<int>(g_engine.lesionIndices.size()); }
EXPORT float* get_lesion_positions() { return g_engine.lesionPositions.data(); }
EXPORT float* get_lesion_normals()   { return g_engine.lesionNormals.data(); }
EXPORT float* get_lesion_colors()    { return g_engine.lesionColors.data(); }
EXPORT float* get_lesion_uvs()       { return g_engine.lesionUvs.data(); }
EXPORT uint32_t* get_lesion_indices(){ return g_engine.lesionIndices.data(); }
EXPORT int get_lesion_diverticula_index_end() { return g_engine.lesionDiverticulaIndexEnd; }
EXPORT int get_lesion_polyp_index_end()       { return g_engine.lesionPolypIndexEnd; }
EXPORT int get_lesion_carcinoma_index_end()   { return g_engine.lesionCarcinomaIndexEnd; }

EXPORT int get_centerline_count() { return ColonEngine::RINGS; }
EXPORT void get_centerline_frame(int idx, float* out12) {
    int i = std::clamp(idx, 0, ColonEngine::RINGS - 1);
    const auto& f = g_engine.frames[i];
    out12[0] = f.pos.x;      out12[1] = f.pos.y;      out12[2] = f.pos.z;
    out12[3] = f.tangent.x;  out12[4] = f.tangent.y;  out12[5] = f.tangent.z;
    out12[6] = f.normal.x;   out12[7] = f.normal.y;   out12[8] = f.normal.z;
    out12[9] = f.binormal.x; out12[10] = f.binormal.y; out12[11] = f.binormal.z;
}

EXPORT int get_anchor_count() { return static_cast<int>(g_engine.anchors.size()); }
EXPORT void get_anchor_data(int idx, float* out11) {
    int i = std::clamp(idx, 0, static_cast<int>(g_engine.anchors.size()) - 1);
    const auto& a = g_engine.anchors[i];
    out11[0] = static_cast<float>(a.id);
    out11[1] = a.t;
    out11[2] = a.sizeMm;
    out11[3] = static_cast<float>(a.morphType);
    out11[4] = static_cast<float>(a.category);
    out11[5] = a.worldPos.x;     out11[6] = a.worldPos.y;     out11[7] = a.worldPos.z;
    out11[8] = a.inwardNormal.x; out11[9] = a.inwardNormal.y; out11[10] = a.inwardNormal.z;
}
