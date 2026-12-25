import { z } from "astro/zod";
import { siteConfig } from "../../site.config";

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜는 YYYY-MM-DD");
const stamp = z.string().regex(/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/, "날짜 또는 날짜와 시각");
const nullableText = z.string().nullable();
const nullableStamp = stamp.nullable();
const categoryIds = siteConfig.categories.map((category) => category.id) as [string, ...string[]];
const tagIds = siteConfig.tags.map((tag) => tag.id) as [string, ...string[]];
const regionIds = siteConfig.regions.map((region) => region.id) as [string, ...string[]];

export const statuses = ["draft", "needs_review", "approved", "published", "stale"] as const;

const httpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), "출처는 https 주소");

export const sourceSchema = z
  .object({
    title: z.string().min(2),
    url: httpsUrl,
    checked_at: dateString,
  })
  .strict();

export const placeSchema = z
  .object({
    place_id: nullableText,
    official_name: nullableText,
    address: nullableText,
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    opening_hours: nullableText,
    weekly_closed_days: z.array(z.string()),
    temporary_closure: nullableText,
    admission: nullableText,
    official_url: httpsUrl.nullable(),
  })
  .strict();

export const summarySchema = z
  .object({
    location: nullableText,
    map_url: httpsUrl.nullable(),
    hours: nullableText,
    weekly_closed: nullableText,
    temporary_closure: nullableText,
    admission: nullableText,
    parking: nullableText,
    transit: nullableText,
    official_url: httpsUrl.nullable(),
  })
  .strict();

export const parkingLotSchema = z
  .object({
    parking_id: z.string().min(1),
    label: z.string().min(1),
    parking_name: nullableText,
    road_address: nullableText,
    lat: z.number().nullable(),
    lng: z.number().nullable(),
    entrance_note: nullableText,
    operating_days: nullableText,
    open_hours: nullableText,
    fee_text: nullableText,
    walking_text: nullableText,
    feature: nullableText,
    capacity: nullableText,
    restrictions: nullableText,
    verified_at: nullableStamp,
    source_url: httpsUrl.nullable(),
  })
  .strict();

export const transportLegSchema = z
  .object({
    summary: nullableText,
    steps: z.array(z.string()),
    note: nullableText,
  })
  .strict();

export const restaurantSchema = z
  .object({
    name: z.string().min(1),
    kind: nullableText,
    address: nullableText,
    access: nullableText,
    rating_text: nullableText,
    review_count_text: nullableText,
    review_scope: nullableText,
    menu: nullableText,
    hours: nullableText,
    parking: nullableText,
    source_url: httpsUrl.nullable(),
    source_label: nullableText,
  })
  .strict();

export const figureSchema = z
  .object({
    section: z.enum(["summary", "transport", "parking", "route", "caution"]),
    src: z.string().regex(/^\/images\/posts\/[^/]+\.(webp|png|jpg)$/, "이미지는 /images/posts/ 한 폴더에 둡니다"),
    alt: z.string().min(8),
    caption: nullableText,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
  })
  .strict();

/** 출발 전 확인 박스. 신규 글에서만 채우며, 값이 있는 항목만 글 맨 위에 큰 글자로 나옵니다. */
export const departureSchema = z
  .object({
    /** 기간. 예: "2027년 1월 9일(토)~1월 31일(일)" */
    period: nullableText.optional(),
    /** 장소 */
    place: nullableText.optional(),
    /** 요금. 무료/유료를 기준과 함께. 예: "입장 무료, 체험 일반 25,000원" */
    fee: nullableText.optional(),
    /** 주차. 면수·요금·무료/유료를 확인한 범위에서 */
    parking: nullableText.optional(),
    /** 셔틀 간격·막차. 없으면 null */
    shuttle: nullableText.optional(),
    /** 내비게이션에 그대로 넣는 주소 한 줄 */
    navi_address: nullableText.optional(),
    /** 예약 필요/현장 접수 등 입장 방식 */
    booking: nullableText.optional(),
    /** 출발 전 꼭 볼 한 줄 주의 */
    note: nullableText.optional(),
  })
  .strict()
  .refine(
    (value) => Object.values(value).some((item) => typeof item === "string" && item.trim()),
    "departure를 적으면 한 항목 이상 채우거나 필드 자체를 빼세요.",
  );

export const routeMapSchema = z
  .object({
    src: z.string().regex(/^\//, "이미지 경로는 /로 시작").nullable(),
    alt: z.string().min(4),
    caption: nullableText,
    schematic: z.boolean(),
    verified: z.boolean(),
  })
  .strict();

const bareClaims = /^(무료|연중무휴|없음|항상 운영|도보\s*\d+\s*분)$/;

function rejectBareClaim(value: string | null, ctx: z.RefinementCtx, path: (string | number)[]) {
  if (value && bareClaims.test(value.trim())) {
    ctx.addIssue({
      code: "custom",
      path,
      message: `비어 있는 값을 ${value.trim()} 으로 채우지 않습니다. 확인되지 않음으로 두세요.`,
    });
  }
}

export const postSchema = z
  .object({
    title: z.string().min(8),
    description: z.string().min(40).max(180),
    date: dateString,
    updated: dateString,
    publishAt: stamp.optional(),
    draft: z.boolean(),
    category: z.enum(categoryIds),
    tags: z.array(z.enum(tagIds)).min(1),
    status: z.enum(statuses),
    /** 화면 표시용 지역 이름. 실재 확인 전이면 null */
    region: nullableText,
    region_id: z.enum(regionIds).nullable(),
    verified_at: nullableStamp,
    published_at: dateString.nullable(),
    /** 맨 위 3줄. 1~3개 */
    lede: z.array(z.string().min(4)).min(1).max(3),
    /** 카드에 붙이는 주제 라벨. 요금·휴무의 단정이 아닙니다. */
    preview_topics: z.array(z.string().min(1)).max(4),
    sample: z.boolean(),
    place: placeSchema,
    summary: summarySchema,
    parking_lots: z.array(parkingLotSchema),
    transport: z
      .object({
        car: transportLegSchema,
        walk: transportLegSchema,
        rail: transportLegSchema,
      })
      .strict(),
    route_map: routeMapSchema.nullable(),
    restaurants: z.array(restaurantSchema),
    cautions: z.array(z.string()),
    sources: z.array(sourceSchema),
    related_slugs: z.array(z.string()),
    hero_image: z.string().regex(/^\//).nullable(),
    hero_alt: nullableText,
    figures: z.array(figureSchema).optional(),
    /** story: 본문(MDX)이 섹션과 이미지를 직접 배치합니다. 표준 정보 블록은 숨깁니다. */
    body_layout: z.enum(["standard", "story"]).optional(),
    author: z.string().min(1).optional(),
    /** story 본문의 바로가기. 없으면 기본 목록을 씁니다. */
    story_anchors: z
      .array(z.object({ href: z.string().regex(/^#[a-z0-9-]+$/), label: z.string().min(1) }).strict())
      .optional(),
    /** 자주 묻는 질문. 본문 아래에 보이고 FAQPage 구조화 데이터로도 나갑니다. */
    faq: z.array(z.object({ q: z.string().min(4), a: z.string().min(4) }).strict()).optional(),
    /** 출발 전 확인 박스(기간·장소·요금·주차·셔틀·내비 주소). 없으면 렌더링하지 않습니다. */
    departure: departureSchema.optional(),
  })
  .strict()
  .superRefine((post, ctx) => {
    rejectBareClaim(post.summary.hours, ctx, ["summary", "hours"]);
    rejectBareClaim(post.summary.weekly_closed, ctx, ["summary", "weekly_closed"]);
    rejectBareClaim(post.summary.admission, ctx, ["summary", "admission"]);
    rejectBareClaim(post.summary.parking, ctx, ["summary", "parking"]);
    rejectBareClaim(post.place.opening_hours, ctx, ["place", "opening_hours"]);
    rejectBareClaim(post.place.admission, ctx, ["place", "admission"]);
    for (const day of post.place.weekly_closed_days) rejectBareClaim(day, ctx, ["place", "weekly_closed_days"]);
    for (const [index, lot] of post.parking_lots.entries()) {
      rejectBareClaim(lot.fee_text, ctx, ["parking_lots", index, "fee_text"]);
      rejectBareClaim(lot.walking_text, ctx, ["parking_lots", index, "walking_text"]);
      rejectBareClaim(lot.open_hours, ctx, ["parking_lots", index, "open_hours"]);
      if (lot.fee_text && /원/.test(lot.fee_text) && !/(분|시간|일|회|대)/.test(lot.fee_text)) {
        ctx.addIssue({
          code: "custom",
          path: ["parking_lots", index, "fee_text"],
          message: "주차 요금에는 분·시간·일·회·대 단위가 필요합니다.",
        });
      }
      if (!post.draft && lot.walking_text && !lot.verified_at) {
        ctx.addIssue({
          code: "custom",
          path: ["parking_lots", index, "walking_text"],
          message: "도보 정보를 발행하려면 그 주차장의 verified_at이 필요합니다.",
        });
      }
    }
    if (!post.draft) {
      if (!post.hero_image) {
        ctx.addIssue({
          code: "custom",
          path: ["hero_image"],
          message: "발행 글에는 1200×675 WebP 썸네일(hero_image)이 필요합니다.",
        });
      } else if (!/^\/images\/posts\/[^/]+\.webp$/.test(post.hero_image)) {
        ctx.addIssue({
          code: "custom",
          path: ["hero_image"],
          message: "썸네일은 /images/posts/ 아래 WebP 한 파일이어야 합니다.",
        });
      }
      if (!post.hero_alt?.trim()) {
        ctx.addIssue({ code: "custom", path: ["hero_alt"], message: "발행 글에는 hero_alt가 필요합니다." });
      }
    } else if (post.hero_image && !post.hero_alt?.trim()) {
      ctx.addIssue({ code: "custom", path: ["hero_alt"], message: "hero_image가 있으면 hero_alt가 필요합니다." });
    }
    if (post.route_map && !post.route_map.schematic && !post.route_map.verified) {
      ctx.addIssue({
        code: "custom",
        path: ["route_map"],
        message: "검증하지 않은 동선 그림은 schematic: true 로 개념도라고 밝혀야 합니다.",
      });
    }
    if (post.route_map?.verified && !post.route_map.src) {
      ctx.addIssue({ code: "custom", path: ["route_map", "src"], message: "검증된 지도는 이미지 경로가 필요합니다." });
    }
    if (post.route_map?.src?.includes("/brand/samples") || post.hero_image?.includes("/brand/samples")) {
      ctx.addIssue({ code: "custom", message: "디자인 샘플 이미지는 글의 사진으로 쓰지 않습니다." });
    }
    if (!post.draft && post.sample) {
      ctx.addIssue({ code: "custom", message: "sample 글은 draft: true 로 두어야 합니다." });
    }
    if (!post.draft && post.status !== "approved" && post.status !== "published") {
      ctx.addIssue({ code: "custom", message: "발행하려면 status가 approved 또는 published여야 합니다." });
    }
    if (post.draft && post.status === "published") {
      ctx.addIssue({ code: "custom", message: "published 상태이면 draft는 false여야 합니다." });
    }
    if (!post.draft && post.sources.length < 1) {
      ctx.addIssue({ code: "custom", path: ["sources"], message: "발행 글에는 출처가 하나 이상 필요합니다." });
    }
    if (!post.draft && !post.verified_at) {
      ctx.addIssue({ code: "custom", path: ["verified_at"], message: "발행 글에는 verified_at이 필요합니다." });
    }
  });

export type PostFrontmatter = z.infer<typeof postSchema>;
export type ParkingLot = z.infer<typeof parkingLotSchema>;
export type Restaurant = z.infer<typeof restaurantSchema>;
export type TransportLeg = z.infer<typeof transportLegSchema>;
export type PostFigure = z.infer<typeof figureSchema>;
export type DepartureInfo = z.infer<typeof departureSchema>;

