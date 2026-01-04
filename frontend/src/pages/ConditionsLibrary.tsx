interface ConditionsLibraryState {
  selectedCategory?: string;  // Filter by category
  searchTerm?: string;        // Search condition name
  filteredConditions: Condition[];
}
