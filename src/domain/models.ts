export type EventStatus = "pending" | "published" | "rejected" | "cancelled" | "completed"
export type RsvpStatus = "going" | "interested" | "not_going"
export type ListingStatus = "pending" | "published" | "rejected" | "closed" | "expired"
export type ProfileRole = "resident" | "admin"
export type ProfileStatus = "active" | "hidden" | "blocked"
export type ReportTarget = "event" | "listing" | "message" | "profile"
export type MapMode = "osm" | "schema" | "both"

export type NamedOption = { id: string; label: string }

export type SchemaBounds = { south: number; west: number; north: number; east: number }

export type SiteSettings = {
  seasonTheme: "winter" | "summer"
  musicEnabled: boolean
  musicTrackUrl: string | null
  heroTitle: string
  heroSubtitle: string
  heroPhrase: string
  welcomeTitle: string
  welcomeText: string
  aboutText: string
  privacyText: string
  rules: string[]
  eventCategories: NamedOption[]
  listingCategories: NamedOption[]
  neighborFilters: string[]
  sections: { chat: boolean; market: boolean; map: boolean; help: boolean }
  listingTtlDays: number
  mapMode: MapMode
  schemaImageUrl: string | null
  schemaBounds: SchemaBounds | null
  mapAdminNote: string
}

export type Profile = {
  id: string
  authUserId: string
  displayName: string
  avatarUrl: string | null
  streetId: string | null
  about: string
  occupation: string
  skills: string[]
  interests: string[]
  services: string
  freeTime: string
  howHelpful: string
  contactMethods: string
  openToChat: boolean
  showOnMap: boolean
  showStreet: boolean
  showAvatar: boolean
  showAbout: boolean
  showServices: boolean
  showName: boolean
  showContacts: boolean
  approximateMapLat: number | null
  approximateMapLng: number | null
  role: ProfileRole
  status: ProfileStatus
  profilePublished: boolean
  consentPersonalData: boolean
  onboardingCompleted: boolean
  trustedPublisher: boolean
  chatMutedUntil: string | null
  createdAt: string
}

export type ProfilePrivate = {
  houseNumber: string
  phone: string
  phoneVerified: boolean
}

export type PublicNeighbor = {
  id: string
  displayName: string
  avatarUrl: string | null
  streetId: string | null
  streetName: string | null
  about: string
  occupation: string
  skills: string[]
  interests: string[]
  services: string
  freeTime: string
  howHelpful: string
  contactMethods: string
  openToChat: boolean
  approximateMapLat: number | null
  approximateMapLng: number | null
  searchText: string
}

export type EventCard = {
  id: string
  authorId: string
  authorName: string
  authorStreetLabel: string
  title: string
  description: string
  category: string | null
  streetId: string | null
  streetName: string | null
  streetLat: number | null
  streetLng: number | null
  locationText: string
  eventDate: string | null
  eventTime: string | null
  dateIsConfirmed: boolean
  capacity: number | null
  price: number | null
  coverUrl: string | null
  accent: string
  status: EventStatus
  createdAt: string
  updatedAt: string
  goingCount: number
  interestedCount: number
  moderationNote: string | null
  contactPhone: string
}

export type EventDraft = {
  title: string
  authorName: string
  authorStreet: string
  description: string
  locationText: string
  eventDate: string
  eventTime: string
  price: string
  category: string
  capacity: string
  streetId: string
  placeLat: number | null
  placeLng: number | null
  accent: string
  contactPhone: string
}

export type RosterEntry = {
  participantId: string
  userId: string
  displayName: string
  phone: string
  responseStatus: RsvpStatus
  signedAt: string
}

export type Street = {
  id: string
  name: string
  geometry: GeoJsonLine | null
  labelLat: number | null
  labelLng: number | null
  mapOrder: number
  isActive: boolean
  source: "osm" | "admin_schema"
}

export type GeoJsonLine = { type: "LineString"; coordinates: [number, number][] }

export type HouseMarker = {
  id: string
  streetId: string | null
  houseLabel: string
  approximateLat: number
  approximateLng: number
  isVisible: boolean
}

export type ChatItem = {
  id: string
  authorId: string
  message: string
  createdAt: string
  authorName: string
  avatarUrl: string | null
}

export type ListingCard = {
  id: string
  authorId: string | null
  authorName: string
  streetName: string | null
  title: string
  description: string
  category: string
  price: number | null
  imageUrl: string | null
  imageUrls: string[]
  streetId: string | null
  status: ListingStatus
  contactMethod: string
  expiresAt: string | null
  createdAt: string
  moderationNote: string | null
}

export type ListingDraft = {
  title: string
  description: string
  category: string
  price: string
  streetId: string
  streetLabel: string
  contactMethod: string
}

export type AppNotification = {
  id: string
  title: string
  message: string
  type: string
  relatedEventId: string | null
  relatedListingId: string | null
  isRead: boolean
  createdAt: string
}

export type NotificationPrefs = {
  newEvents: boolean
  rsvp: boolean
  eventChanges: boolean
  chat: boolean
  listings: boolean
}

export type Favorite = { id: string; targetType: "event" | "listing"; targetId: string }

export type ReportItem = {
  id: string
  reporterId: string
  targetType: ReportTarget
  targetId: string
  reason: string
  status: "open" | "reviewed" | "dismissed"
  createdAt: string
}

export type EventPhoto = {
  id: string
  eventId: string
  authorId: string
  imageUrl: string
  caption: string
  createdAt: string
}
