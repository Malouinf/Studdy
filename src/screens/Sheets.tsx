import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import {
  ArrowUpRight,
  Bookmark,
  Search,
  Heart,
  Plus,
  SlidersHorizontal,
  Users,
  ArrowRight,
  Sparkles,
  BookOpen,
  Clock,
} from "lucide-react-native";
import { C, common, font } from "../theme";
import { useStore } from "../store";
import { canReadSheet, publicRanking } from "../domain/privacy";
import type { Sheet, Subject } from "../domain/types";
import { SUBJECT_STYLE, SUBJECTS } from "../data";
import {
  Avatar,
  Btn,
  Chip,
  Empty,
  IconButton,
  SectionHead,
} from "../components/ui";
import { HeroArt, CoverArt } from "../components/illustrations";
export function Sheets({
  onOpen,
  onCreate,
  onFriends,
  notify,
}: {
  onOpen: (id: string) => void;
  onCreate: () => void;
  onFriends: () => void;
  notify: (s: string) => void;
}) {
  const { state, update } = useStore();
  const { width } = useWindowDimensions();
  const [subject, setSubject] = useState<Subject | "Tout">("Tout");
  const [query, setQuery] = useState("");
  const [view, setView] = useState("Toutes les fiches");
  const [level, setLevel] = useState("Tous les niveaux");
  const [sort, setSort] = useState<"recent" | "popular">("recent");
  const [filters, setFilters] = useState(false);
  const wide = width > 1230;
  const cardsAcross = width >= 760;
  const available = state.sheets.filter((s) => canReadSheet(s, state));
  const sheets = useMemo(
    () =>
      available
        .filter(
          (s) =>
            (subject === "Tout" || s.subject === subject) &&
            (level === "Tous les niveaux" || s.level === level) &&
            (view !== "Mes favoris" || s.saved) &&
            (view !== "Mes fiches" || s.authorId === "me") &&
            (view !== "Entre amis" ||
              state.people.some(
                (p) => p.id === s.authorId && p.friendship === "accepted",
              )) &&
            `${s.title} ${s.chapter} ${s.subject}`
              .toLocaleLowerCase("fr")
              .includes(query.toLocaleLowerCase("fr")),
        )
        .sort((a, b) =>
          sort === "popular" ? b.likes - a.likes : b.createdAt - a.createdAt,
        ),
    [state, subject, query, view, level, sort],
  );
  const ranks = publicRanking(state).slice(0, 3);
  return (
    <View style={{ flexDirection: "row", gap: 30, alignItems: "flex-start" }}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View
          style={[
            common.row,
            { justifyContent: "space-between", marginBottom: 24, gap: 10 },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[common.title, { fontSize: width < 600 ? 25 : 29 }]}>
              Les bonnes fiches, au bon endroit.
            </Text>
            <Text style={[common.subtitle, { marginTop: 5 }]}>
              Un peu d’entraide. Beaucoup de déclics.
            </Text>
          </View>
          {width > 780 ? (
            <Btn icon={Plus} onPress={onCreate}>
              Partager une fiche
            </Btn>
          ) : (
            <IconButton
              icon={Plus}
              onPress={onCreate}
              label="Partager une fiche"
              color={C.coral}
            />
          )}
        </View>
        <View
          style={{
            backgroundColor: "#FFF275",
            borderRadius: 21,
            flexDirection: "row",
            overflow: "hidden",
            minHeight: 224,
            marginBottom: 28,
          }}
        >
          <View style={{ flex: 1, padding: width < 600 ? 23 : 29, zIndex: 1 }}>
            <View style={[common.row, { gap: 6, marginBottom: 13 }]}>
              <Sparkles size={14} color={C.green} />
              <Text
                style={{
                  fontFamily: font.bold,
                  fontSize: 10,
                  letterSpacing: 1.7,
                  color: C.green,
                }}
              >
                ON AVANCE ENSEMBLE
              </Text>
            </View>
            <Text
              style={{
                fontFamily: font.bold,
                fontSize: width < 600 ? 28 : 34,
                color: C.ink,
                letterSpacing: -1.5,
                lineHeight: width < 600 ? 34 : 41,
              }}
            >
              Moins de stress.{`\n`}Plus de bonnes notes.
            </Text>
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: 12,
                lineHeight: 20,
                color: "#584271",
                marginTop: 10,
                maxWidth: 310,
              }}
            >
              Les fiches de tes potes, pour comprendre à ta façon.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setView("Toutes les fiches");
                setSort("popular");
                setSubject("Tout");
                setQuery("");
                notify("Les fiches les plus utiles sont affichées en premier.");
              }}
              style={[common.row, { gap: 8, marginTop: 19 }]}
            >
              <Text
                style={{ fontFamily: font.bold, fontSize: 12, color: C.ink }}
              >
                Trouver mon prochain déclic
              </Text>
              <ArrowRight size={16} color={C.ink} />
            </Pressable>
          </View>
          {width > 640 && (
            <View
              style={{
                width: "37%",
                minWidth: 200,
                maxWidth: 285,
                marginRight: 10,
              }}
            >
              <HeroArt />
            </View>
          )}
        </View>
        <View
          style={[
            common.row,
            {
              borderBottomWidth: 1,
              borderBottomColor: C.line,
              marginBottom: 22,
              gap: width < 600 ? 18 : 28,
              flexWrap: "wrap",
            },
          ]}
        >
          {["Toutes les fiches", "Entre amis", "Mes favoris", "Mes fiches"].map(
            (v) => (
              <Pressable
                key={v}
                accessibilityRole="button"
                onPress={() => setView(v)}
                style={{
                  paddingBottom: 14,
                  borderBottomWidth: 2,
                  borderBottomColor: v === view ? C.coral : "transparent",
                }}
              >
                <Text
                  style={{
                    fontFamily: v === view ? font.bold : font.medium,
                    color: v === view ? C.coral : C.muted,
                    fontSize: 12,
                  }}
                >
                  {v}
                </Text>
              </Pressable>
            ),
          )}
        </View>
        <View style={[common.row, { gap: 10, marginBottom: 15 }]}>
          <View
            style={[
              common.row,
              common.input,
              {
                flex: 1,
                backgroundColor: C.white,
                paddingVertical: 0,
                gap: 11,
              },
            ]}
          >
            <Search size={18} color={C.muted} />
            <TextInput
              accessibilityLabel="Rechercher une fiche"
              value={query}
              onChangeText={setQuery}
              placeholder="Une matière, un chapitre, un petit coup de pouce…"
              placeholderTextColor="#A0A59E"
              style={
                {
                  fontFamily: font.regular,
                  color: C.ink,
                  fontSize: 12,
                  flex: 1,
                  height: 45,
                  outlineStyle: "none",
                } as any
              }
            />
          </View>
          <Btn
            secondary
            icon={SlidersHorizontal}
            onPress={() => setFilters(!filters)}
          >
            Filtres
          </Btn>
        </View>
        {filters && (
          <View
            style={{
              gap: 12,
              marginBottom: 16,
              padding: 14,
              backgroundColor: C.pale,
              borderRadius: 12,
            }}
          >
            <Text style={common.label}>Niveau</Text>
            <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap" }}>
              {["Tous les niveaux", "Seconde", "Première", "Terminale"].map(
                (l) => (
                  <Chip
                    key={l}
                    label={l}
                    active={level === l}
                    onPress={() => setLevel(l)}
                  />
                ),
              )}
            </View>
          </View>
        )}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 2, marginBottom: 22 }}
        >
          <Chip
            label="Tout"
            active={subject === "Tout"}
            onPress={() => setSubject("Tout")}
          />
          {SUBJECTS.map((s) => (
            <Chip
              key={s}
              label={
                s === "Mathématiques"
                  ? "Maths"
                  : s === "Physique-chimie"
                    ? "Physique"
                    : s
              }
              active={subject === s}
              onPress={() => setSubject(s)}
            />
          ))}
        </ScrollView>
        <View
          style={[
            common.row,
            { justifyContent: "space-between", marginBottom: 16 },
          ]}
        >
          <Text
            style={{ fontFamily: font.medium, fontSize: 12, color: C.muted }}
          >
            {sheets.length} fiche{sheets.length > 1 ? "s" : ""} à découvrir
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setSort(sort === "recent" ? "popular" : "recent")}
          >
            <Text
              style={{ fontFamily: font.medium, fontSize: 12, color: C.ink }}
            >
              {sort === "recent" ? "Plus récentes" : "Plus utiles"} ↓
            </Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: "row", gap: 18, flexWrap: "wrap" }}>
          {sheets.map((sheet) => (
            <View
              key={sheet.id}
              style={{
                width: cardsAcross ? "48.5%" : "100%",
                flexGrow: cardsAcross ? 1 : 0,
                maxWidth: cardsAcross ? "50%" : "100%",
              }}
            >
              <SheetCard
                sheet={sheet}
                onOpen={() => onOpen(sheet.id)}
                onSave={() =>
                  update((s) => ({
                    ...s,
                    sheets: s.sheets.map((x) =>
                      x.id === sheet.id ? { ...x, saved: !x.saved } : x,
                    ),
                  }))
                }
              />
            </View>
          ))}
        </View>
        {sheets.length === 0 && (
          <Empty
            title="Pas encore de fiche ici"
            detail="Essaie une autre recherche ou partage la première fiche."
          />
        )}
        <View
          style={[
            common.row,
            { justifyContent: "center", gap: 6, paddingVertical: 30 },
          ]}
        >
          <BookOpen size={13} color={C.muted} />
          <Text
            style={{ fontFamily: font.regular, fontSize: 11, color: C.muted }}
          >
            Le savoir, c’est encore mieux quand ça se partage.
          </Text>
        </View>
      </View>
      {wide && (
        <View style={{ width: 257, gap: 24 }}>
          <View style={[common.panel, { padding: 20 }]}>
            <View style={[common.row, { gap: 11, marginBottom: 19 }]}>
              <Avatar
                name={state.name.slice(0, 2).toUpperCase()}
                color="#FFF275"
                size={44}
              />
              <View>
                <Text
                  style={{ fontFamily: font.bold, fontSize: 15, color: C.ink }}
                >
                  Salut {state.name} !
                </Text>
                <Text
                  style={{
                    fontFamily: font.regular,
                    fontSize: 11,
                    color: C.muted,
                    marginTop: 3,
                  }}
                >
                  {state.level} · Saint-Érembert
                </Text>
              </View>
            </View>
            <View
              style={{ height: 1, backgroundColor: C.line, marginBottom: 17 }}
            />
            <View style={[common.row, { justifyContent: "space-around" }]}>
              {[
                {
                  n: state.sheets.filter((s) => s.authorId === "me").length,
                  l: "fiche partagée",
                },
                { n: available.filter((s) => s.saved).length, l: "favori" },
              ].map((stat) => (
                <View key={stat.l} style={{ alignItems: "center", gap: 3 }}>
                  <Text
                    style={{
                      fontFamily: font.bold,
                      fontSize: 24,
                      color: C.ink,
                    }}
                  >
                    {stat.n}
                  </Text>
                  <Text
                    style={{
                      fontFamily: font.regular,
                      fontSize: 10,
                      color: C.muted,
                    }}
                  >
                    {stat.l}
                    {stat.n > 1 ? "s" : ""}
                  </Text>
                </View>
              ))}
            </View>
          </View>
          <View>
            <SectionHead title="Les coups de pouce" />
            <Text
              style={[
                common.subtitle,
                { fontSize: 11, marginTop: -10, marginBottom: 19 },
              ]}
            >
              Ils font grandir la bibliothèque.
            </Text>
            {ranks.map(([id, score], i) => {
              const p = state.people.find((p) => p.id === id);
              return (
                <View
                  key={id}
                  style={[common.row, { marginBottom: 17, gap: 10 }]}
                >
                  <Text
                    style={{
                      fontFamily: font.bold,
                      fontSize: 12,
                      color: i === 0 ? C.coral : C.muted,
                      width: 13,
                    }}
                  >
                    {i + 1}
                  </Text>
                  <Avatar
                    name={p?.initials ?? "MO"}
                    color={p?.color}
                    size={35}
                  />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontFamily: font.bold,
                        fontSize: 12,
                        color: C.ink,
                      }}
                    >
                      {p?.name ?? state.name}
                    </Text>
                    <Text
                      style={{
                        fontFamily: font.regular,
                        fontSize: 10,
                        color: C.muted,
                        marginTop: 3,
                      }}
                    >
                      {score} coups de pouce
                    </Text>
                  </View>
                  {i === 0 && <Sparkles size={17} color={C.coral} />}
                </View>
              );
            })}
            <Text
              style={{ color: C.muted, fontFamily: font.regular, fontSize: 10 }}
            >
              Classement local · fiches publiques
            </Text>
          </View>
          <View
            style={{
              backgroundColor: C.paleGreen,
              padding: 21,
              borderRadius: 18,
            }}
          >
            <View style={[common.row, { gap: 8, marginBottom: 13 }]}>
              <Users size={19} color={C.green} />
              <Text
                style={{ fontFamily: font.bold, fontSize: 16, color: C.ink }}
              >
                Mieux à plusieurs.
              </Text>
            </View>
            <View style={[common.row, { marginBottom: 13 }]}>
              {state.people
                .filter(
                  (p) =>
                    p.friendship === "accepted" &&
                    !state.blocked.includes(p.id),
                )
                .slice(0, 4)
                .map((p) => (
                  <View
                    key={p.id}
                    style={{
                      marginRight: -7,
                      borderRadius: 16,
                      borderWidth: 3,
                      borderColor: C.paleGreen,
                    }}
                  >
                    <Avatar name={p.initials} color={p.color} size={31} />
                  </View>
                ))}
            </View>
            <Text
              style={{
                fontFamily: font.regular,
                fontSize: 12,
                color: "#78836E",
                lineHeight: 20,
              }}
            >
              Retrouve tes potes et partage tes meilleures trouvailles.
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={onFriends}
              style={[
                common.row,
                { marginTop: 16, justifyContent: "space-between" },
              ]}
            >
              <Text
                style={{ fontFamily: font.bold, fontSize: 12, color: C.green }}
              >
                Voir mes amis
              </Text>
              <ArrowUpRight size={17} color={C.green} />
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
function SheetCard({
  sheet,
  onOpen,
  onSave,
}: {
  sheet: Sheet;
  onOpen: () => void;
  onSave: () => void;
}) {
  const { state } = useStore();
  const author = state.people.find((p) => p.id === sheet.authorId);
  const style = SUBJECT_STYLE[sheet.subject];
  return (
    <View
      style={{
        backgroundColor: C.white,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: C.line,
        overflow: "hidden",
      }}
    >
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={`Ouvrir ${sheet.title}`}
        style={({ hovered }: { pressed: boolean; hovered?: boolean }) => ({
          opacity: hovered ? 0.88 : 1,
        })}
      >
        <View style={{ height: 144 }}>
          <CoverArt subject={sheet.subject} />
          <View
            style={{
              position: "absolute",
              left: 14,
              top: 12,
              backgroundColor: "#FFFFFFC9",
              paddingVertical: 5,
              paddingHorizontal: 9,
              borderRadius: 6,
            }}
          >
            <Text
              style={{
                fontFamily: font.bold,
                fontSize: 9,
                letterSpacing: 0.8,
                color: style.ink,
              }}
            >
              {style.short}
            </Text>
          </View>
        </View>
        <View style={{ padding: 18, paddingBottom: 11 }}>
          <View style={[common.row, { gap: 6, marginBottom: 9 }]}>
            <Text
              style={{ fontFamily: font.medium, fontSize: 10, color: C.muted }}
            >
              {sheet.level}
            </Text>
            <Text style={{ color: "#CED2CA", fontSize: 10 }}>•</Text>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: font.regular,
                fontSize: 10,
                color: C.muted,
                flex: 1,
              }}
            >
              {sheet.chapter}
            </Text>
            {sheet.visibility === "friends" && (
              <Users size={12} color={C.green} />
            )}
          </View>
          <Text
            numberOfLines={2}
            style={{
              fontFamily: font.bold,
              fontSize: 16,
              letterSpacing: -0.35,
              color: C.ink,
              minHeight: 43,
              lineHeight: 22,
            }}
          >
            {sheet.title}
          </Text>
        </View>
      </Pressable>
      <View
        style={[
          common.row,
          { paddingHorizontal: 17, paddingBottom: 13, gap: 7 },
        ]}
      >
        <Avatar
          name={author?.initials ?? "MO"}
          color={author?.color}
          size={25}
        />
        <Text
          style={{
            fontFamily: font.medium,
            fontSize: 10,
            color: C.muted,
            flex: 1,
          }}
        >
          {author?.name ?? state.name}
        </Text>
        <Heart
          size={13}
          color={sheet.liked ? C.coral : "#9CA494"}
          fill={sheet.liked ? C.coral : "none"}
        />
        <Text style={{ fontFamily: font.medium, fontSize: 11, color: C.muted }}>
          {sheet.likes}
        </Text>
        <IconButton
          icon={Bookmark}
          onPress={onSave}
          label={sheet.saved ? "Retirer des favoris" : "Ajouter aux favoris"}
          color={sheet.saved ? C.coral : "#9CA494"}
          active={sheet.saved}
        />
      </View>
    </View>
  );
}
