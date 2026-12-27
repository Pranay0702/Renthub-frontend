export const PROPERTY_TYPES = ['ROOM', 'FLAT', 'APARTMENT', 'HOSTEL', 'HOUSE']
export const FURNISHING = [['UNFURNISHED', 'Unfurnished'], ['SEMI_FURNISHED', 'Semi-furnished'], ['FURNISHED', 'Furnished']]
export const GENDER_PREFERENCES = [['ANY', 'Open to all'], ['MALE', 'Male only'], ['FEMALE', 'Female only']]

/** Where the map opens before a city is chosen: Kathmandu Valley. */
export const DEFAULT_CENTER = [27.7, 85.33]

/** OpenStreetMap's own tiles: free, no API key, attribution required. */
export const MAP_TILES = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
}
