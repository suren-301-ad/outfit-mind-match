import React, { useState, useEffect } from 'react';
import { Plus, Search, Filter, Grid3X3, List, X, ChevronDown, Trash2, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { api, ClothingItem } from '@/lib/api';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';

const MyWardrobe = () => {
  const [activeFilters, setActiveFilters] = useState<{
    categories: string[];
    colors: string[];
    styles: string[];
  }>({
    categories: [],
    colors: [],
    styles: []
  });

  const [filterOpen, setFilterOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [clothingItems, setClothingItems] = useState<ClothingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingItem, setDeletingItem] = useState<string | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<ClothingItem | null>(null);
  const { toast } = useToast();

  // Fetch clothing items from API
  useEffect(() => {
    const fetchClothingItems = async () => {
      try {
        setLoading(true);
        const response = await api.getClothingItems();
        if (response.success) {
          setClothingItems(response.items || []);
        } else {
          throw new Error(response.error || 'Failed to load wardrobe items');
        }
      } catch (error) {
        console.error('Error fetching wardrobe:', error);
        setError(error instanceof Error ? error.message : 'Failed to load wardrobe');
      } finally {
        setLoading(false);
      }
    };

    fetchClothingItems();
  }, []);

  // Extract unique filter values from real data
  const categories = Array.from(new Set(clothingItems.map(item => 
    item.category.charAt(0).toUpperCase() + item.category.slice(1)
  )));
  const colors = Array.from(new Set(clothingItems.map(item => item.primary_color)));
  const styles = Array.from(new Set(clothingItems.flatMap(item => item.style_tags)));

  // Apply filters to items
  const filteredItems = clothingItems.filter(item => {
    const itemCategory = item.category.charAt(0).toUpperCase() + item.category.slice(1);
    
    if (activeFilters.categories.length > 0 && !activeFilters.categories.includes(itemCategory)) {
      return false;
    }
    if (activeFilters.colors.length > 0 && !activeFilters.colors.includes(item.primary_color)) {
      return false;
    }
    if (activeFilters.styles.length > 0 && !item.style_tags.some(tag => activeFilters.styles.includes(tag))) {
      return false;
    }
    return true;
  });

  // Toggle filter selection
  const toggleFilter = (type: 'categories' | 'colors' | 'styles', value: string) => {
    setActiveFilters(prev => {
      const currentFilters = [...prev[type]];
      if (currentFilters.includes(value)) {
        return {
          ...prev,
          [type]: currentFilters.filter(item => item !== value)
        };
      } else {
        return {
          ...prev,
          [type]: [...currentFilters, value]
        };
      }
    });
  };

  // Clear all filters
  const clearFilters = () => {
    setActiveFilters({
      categories: [],
      colors: [],
      styles: []
    });
  };

  // Handle delete item
  const handleDeleteItem = async (item: ClothingItem) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  // Confirm delete
  const confirmDelete = async () => {
    if (!itemToDelete) return;

    try {
      setDeletingItem(itemToDelete.id);
      const response = await api.deleteClothingItem(itemToDelete.id);
      
      if (response.success) {
        // Remove item from state
        setClothingItems(prev => prev.filter(item => item.id !== itemToDelete.id));
        
        toast({
          title: "Item deleted",
          description: `${itemToDelete.name} has been removed from your wardrobe.`,
        });
      } else {
        throw new Error(response.message || 'Failed to delete item');
      }
    } catch (error) {
      console.error('Error deleting item:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : 'Failed to delete item',
        variant: "destructive",
      });
    } finally {
      setDeletingItem(null);
      setItemToDelete(null);
      setDeleteDialogOpen(false);
    }
  };

  // Check if any filters are active
  const hasActiveFilters = 
    activeFilters.categories.length > 0 || 
    activeFilters.colors.length > 0 || 
    activeFilters.styles.length > 0;

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-6">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">My Wardrobe</h1>
            <p className="text-muted-foreground">Organize and manage your clothing collection</p>
          </div>

          {/* Actions Bar */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input 
                  placeholder="Search your wardrobe..." 
                  className="pl-10 neomorphic-input"
                />
              </div>

              {/* Filters */}
              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    className={`neomorphic-button ${hasActiveFilters ? 'border-primary text-primary' : ''}`}
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    Filters
                    {hasActiveFilters && (
                      <Badge variant="secondary" className="ml-2 h-5 w-5 rounded-full p-0 flex items-center justify-center text-xs">
                        {activeFilters.categories.length + activeFilters.colors.length + activeFilters.styles.length}
                      </Badge>
                    )}
                    <ChevronDown className="w-4 h-4 ml-2" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-80 p-4" align="start">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="font-medium">Filters</h4>
                      {hasActiveFilters && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={clearFilters}
                          className="h-auto p-1 text-xs"
                        >
                          Clear all
                        </Button>
                      )}
                    </div>

                    {/* Categories */}
                    <div>
                      <h5 className="font-medium mb-2 text-sm">Categories</h5>
                      <div className="space-y-2">
                        {categories.map(category => (
                          <div key={category} className="flex items-center space-x-2">
                            <Checkbox
                              id={`category-${category}`}
                              checked={activeFilters.categories.includes(category)}
                              onCheckedChange={() => toggleFilter('categories', category)}
                            />
                            <label htmlFor={`category-${category}`} className="text-sm cursor-pointer">
                              {category}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Colors */}
                    <div>
                      <h5 className="font-medium mb-2 text-sm">Colors</h5>
                      <div className="space-y-2">
                        {colors.map(color => (
                          <div key={color} className="flex items-center space-x-2">
                            <Checkbox
                              id={`color-${color}`}
                              checked={activeFilters.colors.includes(color)}
                              onCheckedChange={() => toggleFilter('colors', color)}
                            />
                            <label htmlFor={`color-${color}`} className="text-sm cursor-pointer">
                              {color}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Styles */}
                    <div>
                      <h5 className="font-medium mb-2 text-sm">Styles</h5>
                      <div className="space-y-2">
                        {styles.map(style => (
                          <div key={style} className="flex items-center space-x-2">
                            <Checkbox
                              id={`style-${style}`}
                              checked={activeFilters.styles.includes(style)}
                              onCheckedChange={() => toggleFilter('styles', style)}
                            />
                            <label htmlFor={`style-${style}`} className="text-sm cursor-pointer">
                              {style}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>

            {/* View Toggle & Add Button */}
            <div className="flex items-center gap-2">
              <div className="flex border rounded-lg p-1 bg-muted/20">
                <Button
                  variant={viewMode === 'grid' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  className="h-8 w-8 p-0"
                >
                  <Grid3X3 className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === 'list' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('list')}
                  className="h-8 w-8 p-0"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
              
              <Link to="/wardrobe/add">
                <Button className="neomorphic-button">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Button>
              </Link>
            </div>
          </div>

          {/* Active Filters Display */}
          {hasActiveFilters && (
            <div className="flex flex-wrap gap-2 mb-6">
              {activeFilters.categories.map(category => (
                <Badge key={`cat-${category}`} variant="secondary" className="flex items-center gap-1">
                  {category}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-destructive" 
                    onClick={() => toggleFilter('categories', category)}
                  />
                </Badge>
              ))}
              {activeFilters.colors.map(color => (
                <Badge key={`col-${color}`} variant="secondary" className="flex items-center gap-1">
                  {color}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-destructive" 
                    onClick={() => toggleFilter('colors', color)}
                  />
                </Badge>
              ))}
              {activeFilters.styles.map(style => (
                <Badge key={`sty-${style}`} variant="secondary" className="flex items-center gap-1">
                  {style}
                  <X 
                    className="w-3 h-3 cursor-pointer hover:text-destructive" 
                    onClick={() => toggleFilter('styles', style)}
                  />
                </Badge>
              ))}
            </div>
          )}

          {/* Stats Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="neomorphic-card p-4 text-center">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Total Items</h3>
              <p className="text-2xl font-bold text-primary">{clothingItems.length}</p>
            </div>
            <div className="neomorphic-card p-4 text-center">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Categories</h3>
              <p className="text-2xl font-bold text-secondary">{categories.length}</p>
            </div>
            <div className="neomorphic-card p-4 text-center">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Favorites</h3>
              <p className="text-2xl font-bold text-accent">{clothingItems.filter(item => item.is_favorite).length}</p>
            </div>
            <div className="neomorphic-card p-4 text-center">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Unworn</h3>
              <p className="text-2xl font-bold text-accent">{clothingItems.filter(item => item.wear_count === 0).length}</p>
            </div>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Loading your wardrobe...</p>
              </div>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <div className="bg-destructive/10 rounded-full p-3 mb-4 inline-flex">
                  <X className="w-6 h-6 text-destructive" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Failed to load wardrobe</h3>
                <p className="text-muted-foreground mb-4">{error}</p>
                <Button onClick={() => window.location.reload()}>Try Again</Button>
              </div>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && clothingItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="bg-muted rounded-full p-3 mb-4">
                <Plus className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-2">Your wardrobe is empty</h3>
              <p className="text-muted-foreground text-sm mb-4">Start by adding your first clothing item</p>
              <Link to="/wardrobe/add">
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Item
                </Button>
              </Link>
            </div>
          )}

          {/* Items Grid/List */}
          {!loading && !error && clothingItems.length > 0 && (
            <div className={`${viewMode === 'grid' 
              ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
              : 'space-y-4'}`}>
              {filteredItems.map((item) => (
                viewMode === 'grid' ? (
                  <div key={item.id} className="neomorphic-card p-4 hover:shadow-lg transition-shadow duration-200 relative group">
                    {/* Delete button - appears on hover */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 bg-background/80 backdrop-blur-sm hover:bg-destructive/10"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleDeleteItem(item)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="aspect-square bg-muted rounded-lg mb-4 flex items-center justify-center overflow-hidden">
                      {item.background_removed_url ? (
                        <img 
                          src={item.background_removed_url} 
                          alt={item.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : item.image_url ? (
                        <img 
                          src={item.image_url} 
                          alt={item.name}
                          className="w-full h-full object-cover rounded-lg"
                        />
                      ) : (
                        <span className="text-muted-foreground">Photo</span>
                      )}
                    </div>
                    <h3 className="font-semibold text-foreground mb-2">{item.name}</h3>
                    <div className="flex flex-wrap gap-1 mb-2">
                      <Badge variant="secondary" className="text-xs">
                        {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                      </Badge>
                      <Badge variant="outline" className="text-xs">{item.primary_color}</Badge>
                      {item.style_tags.slice(0, 2).map(tag => (
                        <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Last worn: {item.last_worn ? new Date(item.last_worn).toLocaleDateString() : 'Never'}
                    </p>
                    <p className="text-xs text-muted-foreground">Worn {item.wear_count} times</p>
                  </div>
                ) : (
                  <div key={item.id} className="neomorphic-card p-4 hover:shadow-lg transition-shadow duration-200 relative group">
                    {/* Delete button - appears on hover */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 z-10">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 bg-background/80 backdrop-blur-sm hover:bg-destructive/10"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => handleDeleteItem(item)}
                            className="text-destructive focus:text-destructive"
                          >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="h-16 w-16 bg-muted rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {item.background_removed_url ? (
                          <img 
                            src={item.background_removed_url} 
                            alt={item.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : item.image_url ? (
                          <img 
                            src={item.image_url} 
                            alt={item.name}
                            className="w-full h-full object-cover rounded-lg"
                          />
                        ) : (
                          <span className="text-muted-foreground text-xs">Photo</span>
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-foreground mb-1">{item.name}</h3>
                        <div className="flex flex-wrap gap-1 mb-1">
                          <Badge variant="secondary" className="text-xs">
                            {item.category.charAt(0).toUpperCase() + item.category.slice(1)}
                          </Badge>
                          <Badge variant="outline" className="text-xs">{item.primary_color}</Badge>
                          {item.style_tags.slice(0, 2).map(tag => (
                            <Badge key={tag} variant="outline" className="text-xs">{tag}</Badge>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Last worn: {item.last_worn ? new Date(item.last_worn).toLocaleDateString() : 'Never'} • 
                          Worn {item.wear_count} times
                        </p>
                      </div>
                    </div>
                  </div>
                )
              ))}
            </div>
          )}

          {/* No filtered results */}
          {!loading && !error && clothingItems.length > 0 && filteredItems.length === 0 && (
            <div className="flex flex-col items-center justify-center py-8">
              <div className="bg-muted rounded-full p-3 mb-4">
                <Filter className="w-6 h-6 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold mb-1">No items match your filters</h3>
              <p className="text-muted-foreground text-sm mb-4">Try changing your filter selection</p>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={clearFilters}
              >
                Clear all filters
              </Button>
            </div>
          )}

          {/* Delete Confirmation Dialog */}
          <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete Clothing Item</AlertDialogTitle>
                <AlertDialogDescription>
                  Are you sure you want to delete "{itemToDelete?.name}"? This action cannot be undone and will permanently remove the item from your wardrobe.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={confirmDelete}
                  disabled={deletingItem !== null}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deletingItem ? 'Deleting...' : 'Delete'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
};

export default MyWardrobe;