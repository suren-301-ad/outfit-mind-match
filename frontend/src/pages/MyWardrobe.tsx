import { Plus, Search, Filter, Grid3X3, List, X, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';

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

  const mockItems = [
    { id: 1, name: 'White Cotton Shirt', category: 'Tops', color: 'White', style: 'Old Money', lastWorn: '2 days ago' },
    { id: 2, name: 'Navy Blue Jeans', category: 'Bottoms', color: 'Navy', style: 'Casual', lastWorn: '1 week ago' },
    { id: 3, name: 'Beige Trench Coat', category: 'Outerwear', color: 'Beige', style: 'Old Money', lastWorn: '3 days ago' },
    { id: 4, name: 'Black Leather Boots', category: 'Shoes', color: 'Black', style: 'Minimalist', lastWorn: '5 days ago' },
  ];

  // Extract unique filter values
  const categories = Array.from(new Set(mockItems.map(item => item.category)));
  const colors = Array.from(new Set(mockItems.map(item => item.color)));
  const styles = Array.from(new Set(mockItems.map(item => item.style)));

  // Apply filters to items
  const filteredItems = mockItems.filter(item => {
    if (activeFilters.categories.length > 0 && !activeFilters.categories.includes(item.category)) {
      return false;
    }
    if (activeFilters.colors.length > 0 && !activeFilters.colors.includes(item.color)) {
      return false;
    }
    if (activeFilters.styles.length > 0 && !activeFilters.styles.includes(item.style)) {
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
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input 
                  placeholder="Search your wardrobe..." 
                  className="pl-10 neomorphic-input"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                <PopoverTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className={`neomorphic-button relative ${hasActiveFilters ? 'border-primary text-primary' : ''}`}
                  >
                    <Filter className="w-4 h-4 mr-2" />
                    Filter
                    {hasActiveFilters && (
                      <Badge className="ml-2 h-4 w-4 p-0 text-xs bg-primary text-primary-foreground">
                        {activeFilters.categories.length + activeFilters.colors.length + activeFilters.styles.length}
                      </Badge>
                    )}
                    <ChevronDown className="w-3 h-3 ml-1" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent 
                  className="w-80 p-4 bg-background border shadow-lg z-50" 
                  align="start"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-medium">Filters</h4>
                      {hasActiveFilters && (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={clearFilters}
                          className="text-xs h-6 px-2"
                        >
                          Clear all
                        </Button>
                      )}
                    </div>

                    {/* Categories */}
                    <div>
                      <h5 className="text-xs font-medium text-muted-foreground mb-2">Category</h5>
                      <div className="space-y-2">
                        {categories.map(category => (
                          <div key={category} className="flex items-center space-x-2">
                            <Checkbox
                              id={`category-${category}`}
                              checked={activeFilters.categories.includes(category)}
                              onCheckedChange={() => toggleFilter('categories', category)}
                              className="h-4 w-4"
                            />
                            <label 
                              htmlFor={`category-${category}`}
                              className="text-sm cursor-pointer"
                            >
                              {category}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Colors */}
                    <div>
                      <h5 className="text-xs font-medium text-muted-foreground mb-2">Color</h5>
                      <div className="space-y-2">
                        {colors.map(color => (
                          <div key={color} className="flex items-center space-x-2">
                            <Checkbox
                              id={`color-${color}`}
                              checked={activeFilters.colors.includes(color)}
                              onCheckedChange={() => toggleFilter('colors', color)}
                              className="h-4 w-4"
                            />
                            <label 
                              htmlFor={`color-${color}`}
                              className="text-sm cursor-pointer"
                            >
                              {color}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Styles */}
                    <div>
                      <h5 className="text-xs font-medium text-muted-foreground mb-2">Style</h5>
                      <div className="space-y-2">
                        {styles.map(style => (
                          <div key={style} className="flex items-center space-x-2">
                            <Checkbox
                              id={`style-${style}`}
                              checked={activeFilters.styles.includes(style)}
                              onCheckedChange={() => toggleFilter('styles', style)}
                              className="h-4 w-4"
                            />
                            <label 
                              htmlFor={`style-${style}`}
                              className="text-sm cursor-pointer"
                            >
                              {style}
                            </label>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>

              <Button 
                variant="outline" 
                size="sm" 
                className={`neomorphic-button ${viewMode === 'grid' ? 'bg-muted' : ''}`}
                onClick={() => setViewMode('grid')}
              >
                <Grid3X3 className="w-4 h-4" />
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                className={`neomorphic-button ${viewMode === 'list' ? 'bg-muted' : ''}`}
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
              <Button asChild className="neomorphic-button bg-primary text-primary-foreground">
                <Link to="/wardrobe/add">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Item
                </Link>
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="neomorphic-card p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Total Items</h3>
              <p className="text-2xl font-bold text-foreground">24</p>
            </div>
            <div className="neomorphic-card p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Categories</h3>
              <p className="text-2xl font-bold text-foreground">8</p>
            </div>
            <div className="neomorphic-card p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Recently Added</h3>
              <p className="text-2xl font-bold text-foreground">3</p>
            </div>
            <div className="neomorphic-card p-4">
              <h3 className="text-sm font-medium text-muted-foreground mb-1">Unworn</h3>
              <p className="text-2xl font-bold text-accent">5</p>
            </div>
          </div>

          {/* Wardrobe Grid */}
          <div className={`${viewMode === 'grid' 
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' 
            : 'space-y-4'}`}>
            {filteredItems.map((item) => (
              viewMode === 'grid' ? (
                <div key={item.id} className="neomorphic-card p-4 hover:shadow-lg transition-shadow duration-200">
                  <div className="aspect-square bg-muted rounded-lg mb-4 flex items-center justify-center">
                    <span className="text-muted-foreground">Photo</span>
                  </div>
                  <h3 className="font-semibold text-foreground mb-2">{item.name}</h3>
                  <div className="flex flex-wrap gap-1 mb-2">
                    <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                    <Badge variant="outline" className="text-xs">{item.color}</Badge>
                    <Badge variant="outline" className="text-xs">{item.style}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">Last worn: {item.lastWorn}</p>
                </div>
              ) : (
                <div key={item.id} className="neomorphic-card p-4 hover:shadow-lg transition-shadow duration-200">
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 bg-muted rounded-lg flex items-center justify-center flex-shrink-0">
                      <span className="text-muted-foreground text-xs">Photo</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground mb-1">{item.name}</h3>
                      <div className="flex flex-wrap gap-1 mb-1">
                        <Badge variant="secondary" className="text-xs">{item.category}</Badge>
                        <Badge variant="outline" className="text-xs">{item.color}</Badge>
                        <Badge variant="outline" className="text-xs">{item.style}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">Last worn: {item.lastWorn}</p>
                    </div>
                  </div>
                </div>
              )
            ))}
            {filteredItems.length === 0 && (
              <div className="col-span-full flex flex-col items-center justify-center py-8">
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyWardrobe;