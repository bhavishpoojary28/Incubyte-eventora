import { useState } from "react";
const photos: [RegExp, string, string][] = [
  [
    /music|concert|jazz/i,
    "music",
    "Audience cheering at a live music festival",
  ],
  [
    /conference|tech|summit/i,
    "conference",
    "Delegates seated in a conference auditorium",
  ],
  [/comedy|stand.up|spoken/i, "comedy", "Microphone in front of an audience"],
  [
    /food|dining|culinary/i,
    "food",
    "Plates of colourful dishes on a shared table",
  ],
  [/film|cinema/i, "film", "Rows of red seats in a dark cinema"],
  [/art|paint|print/i, "art", "Paintbrushes covered in vibrant colours"],
  [/sport|run|athletic/i, "sports", "Sprinter crouched at the starting line"],
  [/outdoor|trek|hike/i, "outdoors", "Hikers on a rocky mountain trail"],
];
export function Cover({ category }: { category: string }) {
  const [, file, alt] = photos.find(([pattern]) => pattern.test(category)) ?? [
    null,
    "stage",
    "Stage lights above a festival crowd",
  ];
  const [failed, setFailed] = useState("");
  return (
    <div className="cover">
      <span>{category}</span>
      {failed !== file && (
        <img
          src={"/photos/" + file + ".jpg"}
          alt={alt}
          loading="lazy"
          onError={() => setFailed(file)}
        />
      )}
    </div>
  );
}
