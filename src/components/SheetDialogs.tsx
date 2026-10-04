import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Switch,
  Pressable,
  Image,
  Platform,
  Linking,
} from "react-native";
import {
  Heart,
  Bookmark,
  Flag,
  MessageCircle,
  FileUp,
  FileText,
  ShieldCheck,
  Trash2,
  Check,
  Lock,
  Globe,
  X,
} from "lucide-react-native";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import { keepLocalAttachment, removeLocalAttachment } from "../files";
import { Btn, Chip, Dialog, Notice, Avatar, IconButton } from "./ui";
import { CoverArt } from "./illustrations";
import { C, common, font } from "../theme";
import { useStore } from "../store";
import { SUBJECTS } from "../data";
import type { Attachment, Level, Sheet, Subject } from "../domain/types";
import { canReadSheet } from "../domain/privacy";
export function SheetDetail({
  id,
  close,
  discuss,
  report,
  notify,
}: {
  id: string;
  close: () => void;
  discuss: (s: Sheet) => void;
  report: (id: string, type: "sheet") => void;
  notify: (s: string) => void;
}) {
  const { state, update } = useStore();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const sheet = state.sheets.find((s) => s.id === id);
  if (!sheet || !canReadSheet(sheet, state))
    return (
      <Dialog title="Fiche indisponible" close={close}>
        <Notice>
          Cette fiche n’est plus accessible avec tes droits actuels.
        </Notice>
      </Dialog>
    );
  const author = state.people.find((p) => p.id === sheet.authorId);
  const change = (partial: Partial<Sheet>) =>
    update((s) => ({
      ...s,
      sheets: s.sheets.map((x) => (x.id === id ? { ...x, ...partial } : x)),
    }));
  const openFile = async () => {
    if (!sheet.attachment) return;
    try {
      if (Platform.OS === "web") {
        // A user-selected local attachment only; never accepts external script URLs.
        if (!sheet.attachment.uri.startsWith("data:"))
          throw new Error("invalid attachment");
        const blob = await (await fetch(sheet.attachment.uri)).blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = sheet.attachment.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else if (await Sharing.isAvailableAsync())
        await Sharing.shareAsync(sheet.attachment.uri);
      else
        notify("Le partage de fichiers n’est pas disponible sur cet appareil.");
    } catch {
      notify("Impossible d’ouvrir le fichier. Essaie de le joindre à nouveau.");
    }
  };
  return (
    <Dialog title={sheet.subject} close={close} wide>
      <View
        style={{
          height: 165,
          borderRadius: 15,
          overflow: "hidden",
          marginBottom: 23,
        }}
      >
        <CoverArt subject={sheet.subject} />
      </View>
      <Text style={[common.title, { marginBottom: 12 }]}>{sheet.title}</Text>
      <View style={[common.row, { gap: 9, marginBottom: 19 }]}>
        <Avatar
          name={author?.initials ?? "MO"}
          color={author?.color}
          size={31}
        />
        <Text style={[common.subtitle, { flex: 1 }]}>
          {author?.name ?? state.name} · {sheet.level}
        </Text>
        {sheet.visibility === "friends" ? (
          <Lock size={16} color={C.green} />
        ) : (
          <Globe size={16} color={C.muted} />
        )}
      </View>
      <Text
        style={{
          fontFamily: font.regular,
          color: C.ink,
          fontSize: 15,
          lineHeight: 27,
          marginBottom: 20,
        }}
        selectable
      >
        {sheet.content}
      </Text>
      {sheet.attachment && (
        <View style={{ marginBottom: 20, gap: 12 }}>
          {sheet.attachment.mime.startsWith("image/") && (
            <Image
              source={{ uri: sheet.attachment.uri }}
              style={{ height: 300, width: "100%", borderRadius: 12 }}
              resizeMode="contain"
            />
          )}
          <Btn secondary icon={FileText} onPress={openFile}>
            {sheet.attachment.name}
          </Btn>
        </View>
      )}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 9 }}>
        <Btn
          icon={Heart}
          secondary={!sheet.liked}
          disabled={sheet.authorId === "me"}
          onPress={() =>
            change({
              liked: !sheet.liked,
              likes: sheet.likes + (sheet.liked ? -1 : 1),
            })
          }
        >
          {sheet.liked ? "Ça m’a aidé !" : "Cette fiche m’aide"} · {sheet.likes}
        </Btn>
        <Btn
          icon={Bookmark}
          secondary
          onPress={() => change({ saved: !sheet.saved })}
        >
          {sheet.saved ? "En favoris" : "Garder"}
        </Btn>
        <Btn icon={MessageCircle} secondary onPress={() => discuss(sheet)}>
          En discuter
        </Btn>
      </View>
      {sheet.authorId === "me" && (
        <View style={{ marginTop: 20, gap: 13 }}>
          <View style={[common.row, { justifyContent: "space-between" }]}>
            <Text style={common.label}>Partager avec mes amis seulement</Text>
            <Switch
              value={sheet.visibility === "friends"}
              onValueChange={(value) =>
                change({ visibility: value ? "friends" : "public" })
              }
              trackColor={{ true: C.green, false: C.line }}
            />
          </View>
          {confirmDelete ? (
            <Notice>La suppression est définitive sur cet appareil.</Notice>
          ) : null}
          <Btn
            secondary
            icon={Trash2}
            onPress={() => {
              if (!confirmDelete) {
                setConfirmDelete(true);
                return;
              }
              try {
                removeLocalAttachment(sheet.attachment?.uri);
              } catch {
                notify("Impossible de supprimer le fichier local.");
                return;
              }
              update((s) => ({
                ...s,
                sheets: s.sheets.filter((x) => x.id !== id),
                conversations: s.conversations.filter((c) => c.sheetId !== id),
              }));
              close();
              notify("Fiche supprimée.");
            }}
          >
            {confirmDelete ? "Confirmer la suppression" : "Supprimer ma fiche"}
          </Btn>
        </View>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => report(id, "sheet")}
        style={[common.row, { gap: 7, marginTop: 22 }]}
      >
        <Flag size={14} color={C.muted} />
        <Text style={{ color: C.muted, fontFamily: font.medium, fontSize: 12 }}>
          Signaler cette fiche
        </Text>
      </Pressable>
    </Dialog>
  );
}
export function PublishDialog({
  close,
  notify,
}: {
  close: () => void;
  notify: (s: string) => void;
}) {
  const { update } = useStore();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<Subject>("Mathématiques");
  const [level, setLevel] = useState<Level>("Première");
  const [chapter, setChapter] = useState("");
  const [content, setContent] = useState("");
  const [friends, setFriends] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [attachment, setAttachment] = useState<Attachment>();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function pick() {
    setError("");
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/jpeg", "image/png"],
        copyToCacheDirectory: true,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (!asset.size || asset.size > 3 * 1024 * 1024) {
        setError(
          "Choisis un PDF ou une image de moins de 3 Mo .",
        );
        return;
      }
      if (
        !["application/pdf", "image/jpeg", "image/png"].includes(
          asset.mimeType ?? "",
        )
      ) {
        setError("Formats acceptés : PDF, JPEG ou PNG.");
        return;
      }
      let uri = asset.uri;
      if (Platform.OS === "web") {
        const blob = asset.file ?? (await (await fetch(uri)).blob());
        uri = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
      } else {
        uri = keepLocalAttachment(uri, asset.name);
      }
      removeLocalAttachment(attachment?.uri);
      setAttachment({
        uri,
        name: asset.name,
        size: asset.size,
        mime: asset.mimeType!,
      });
    } catch {
      setError("Le fichier n’a pas pu être importé. Réessaie.");
    } finally {
      setBusy(false);
    }
  }
  function submit() {
    if (!title.trim() || !chapter.trim() || (!content.trim() && !attachment)) {
      setError("Ajoute un titre, un chapitre et du texte ou un fichier.");
      return;
    }
    if (!agreed) {
      setError("Confirme que ta fiche respecte les règles de partage.");
      return;
    }
    const newSheet: Sheet = {
      id: `s-${Date.now()}`,
      title: title.trim(),
      chapter: chapter.trim(),
      subject,
      level,
      content: content.trim(),
      visibility: friends ? "friends" : "public",
      authorId: "me",
      likes: 0,
      liked: false,
      saved: false,
      createdAt: Date.now(),
      attachment,
    };
    update((s) => ({ ...s, sheets: [newSheet, ...s.sheets] }));
    close();
    notify("Ta fiche a été ajoutée à la bibliothèque locale.");
  }
  return (
    <Dialog
      title="Ton savoir peut aider quelqu’un."
      close={() => {
        try {
          removeLocalAttachment(attachment?.uri);
          close();
        } catch {
          setError("Impossible de supprimer la pièce jointe temporaire.");
        }
      }}
    >
      <Text style={[common.subtitle, { marginBottom: 20 }]}>
        Une notion comprise, une fiche partagée.
      </Text>
      <View style={{ gap: 18 }}>
        <View>
          <Text style={common.label}>Titre de la fiche *</Text>
          <TextInput
            accessibilityLabel="Titre de la fiche"
            style={common.input}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
            placeholder="Ex. Les dérivées, enfin comprises"
          />
        </View>
        <View>
          <Text style={common.label}>Matière *</Text>
          <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap" }}>
            {SUBJECTS.map((s) => (
              <Chip
                key={s}
                label={s}
                active={subject === s}
                onPress={() => setSubject(s)}
              />
            ))}
          </View>
        </View>
        <View>
          <Text style={common.label}>Niveau *</Text>
          <View style={[common.row, { gap: 7 }]}>
            {(["Seconde", "Première", "Terminale"] as Level[]).map((l) => (
              <Chip
                key={l}
                label={l}
                active={level === l}
                onPress={() => setLevel(l)}
              />
            ))}
          </View>
        </View>
        <View>
          <Text style={common.label}>Chapitre *</Text>
          <TextInput
            accessibilityLabel="Chapitre"
            style={common.input}
            value={chapter}
            onChangeText={setChapter}
            maxLength={90}
            placeholder="Ex. Dérivation"
          />
        </View>
        <View>
          <Text style={common.label}>Ta fiche</Text>
          <TextInput
            accessibilityLabel="Contenu de la fiche"
            style={[
              common.input,
              { minHeight: 150, textAlignVertical: "top", lineHeight: 23 },
            ]}
            multiline
            value={content}
            onChangeText={setContent}
            maxLength={20000}
            placeholder="Explique avec tes mots, ajoute les formules à retenir…"
          />
        </View>
        <Btn secondary icon={FileUp} disabled={busy} onPress={pick}>
          {busy
            ? "Import en cours…"
            : attachment
              ? attachment.name
              : "Joindre un PDF ou une photo · 3 Mo max."}
        </Btn>
        {attachment && (
          <Btn
            secondary
            small
            icon={X}
            onPress={() => {
              try {
                removeLocalAttachment(attachment?.uri);
                setAttachment(undefined);
              } catch {
                setError("Impossible de retirer le fichier local.");
              }
            }}
          >
            Retirer le fichier
          </Btn>
        )}
        <View style={[common.row, { gap: 12 }]}>
          <Lock size={19} color={C.green} />
          <View style={{ flex: 1 }}>
            <Text style={common.label}>Mes amis seulement</Text>
            <Text style={[common.subtitle, { fontSize: 11 }]}>
              {friends
                ? "Visible uniquement par tes amis acceptés."
                : "Visible par les membres du lycée."}
            </Text>
          </View>
          <Switch
            value={friends}
            onValueChange={setFriends}
            trackColor={{ true: C.green, false: C.line }}
          />
        </View>
        <Pressable
          accessibilityRole="checkbox"
          aria-checked={agreed}
          accessibilityState={{ checked: agreed }}
          onPress={() => setAgreed(!agreed)}
          style={[common.row, { alignItems: "flex-start", gap: 10 }]}
        >
          <View
            style={{
              width: 22,
              height: 22,
              borderWidth: 1,
              borderColor: agreed ? C.green : C.line,
              borderRadius: 6,
              backgroundColor: agreed ? C.green : C.white,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {agreed && <Check size={15} color={C.white} />}
          </View>
          <Text
            style={{
              flex: 1,
              fontFamily: font.regular,
              fontSize: 12,
              color: C.ink,
              lineHeight: 20,
            }}
          >
            Je partage une fiche de cours ou de révision dont j’ai les droits,
            pas un corrigé d’évaluation en cours.
          </Text>
        </Pressable>
        <Notice icon={ShieldCheck}>
          Cette publication reste sur ton appareil. Aucun fichier
          n’est envoyé à d’autres élèves.
        </Notice>
        {error && (
          <Text
            accessibilityRole="alert"
            style={{ color: "#B14135", fontFamily: font.medium }}
          >
            {error}
          </Text>
        )}
        <Btn icon={PlusIcon} onPress={submit} disabled={busy}>
          Partager ma fiche
        </Btn>
      </View>
    </Dialog>
  );
}
const PlusIcon = FileText;
export function ReportDialog({
  target,
  close,
  notify,
}: {
  target: { id: string; type: "sheet" | "user" | "message" };
  close: () => void;
  notify: (s: string) => void;
}) {
  const { state, update } = useStore();
  const [reason, setReason] = useState("Harcèlement ou propos blessants");
  return (
    <Dialog title="Signaler un problème" close={close}>
      <Text style={[common.subtitle, { marginBottom: 18 }]}>
        Choisis le motif qui correspond le mieux.
      </Text>
      <View style={{ gap: 9 }}>
        {[
          "Harcèlement ou propos blessants",
          "Corrigé d’une évaluation en cours",
          "Contenu inapproprié",
          "Données personnelles",
          "Autre problème",
        ].map((r) => (
          <Chip
            key={r}
            label={r}
            active={r === reason}
            onPress={() => setReason(r)}
          />
        ))}
      </View>
      <View style={{ marginVertical: 18 }}>
        <Notice>
          Ce signalement sera enregistré sur cet appareil, mais ne
          sera pas transmis à un modérateur.
        </Notice>
      </View>
      <Btn
        icon={Flag}
        onPress={() => {
          if (
            state.reports.some(
              (r) => r.targetId === target.id && r.type === target.type,
            )
          ) {
            notify("Tu as déjà signalé ce contenu.");
            close();
            return;
          }
          update((s) => ({
            ...s,
            reports: [
              ...s.reports,
              {
                id: `r-${Date.now()}`,
                targetId: target.id,
                type: target.type,
                reason,
                createdAt: Date.now(),
              },
            ],
          }));
          close();
          notify("Signalement enregistré localement.");
        }}
      >
        Enregistrer le signalement
      </Btn>
    </Dialog>
  );
}
