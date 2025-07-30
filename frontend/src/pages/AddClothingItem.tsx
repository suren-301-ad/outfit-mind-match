import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, ImageIcon, X, Upload, Save, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Camera as CapacitorCamera, CameraResultType, CameraSource } from '@capacitor/camera';
import { api } from '@/lib/api';

const AddClothingItem = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: '',
    color: '',
    brand: '',
    size: '',
    style: '',
    notes: '',
    tags: [] as string[],
    purchaseDate: '',
    price: ''
  });

  const [currentTag, setCurrentTag] = useState('');

  const categories = [
    'Tops', 'Bottoms', 'Dresses', 'Outerwear', 'Shoes', 
    'Accessories', 'Underwear', 'Sleepwear', 'Activewear', 'Formal'
  ];

  const styles = [
    'Casual', 'Formal', 'Business', 'Streetwear', 'Vintage', 
    'Minimalist', 'Bohemian', 'Preppy', 'Edgy', 'Romantic'
  ];

  const colors = [
    'Black', 'White', 'Gray', 'Navy', 'Brown', 'Beige', 'Cream',
    'Red', 'Pink', 'Purple', 'Blue', 'Green', 'Yellow', 'Orange'
  ];

  const sizes = [
    'XS', 'S', 'M', 'L', 'XL', 'XXL', 
    '6', '7', '8', '9', '10', '11', '12', '13', '14', '16', '18'
  ];

  const handleTakePhoto = async () => {
    try {
      setIsLoading(true);
      const image = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera,
      });
      
      setSelectedImage(image.dataUrl || null);
      toast({
        title: 'Photo captured',
        description: 'Your photo has been successfully captured.',
      });
    } catch (error) {
      console.error('Error taking photo:', error);
      toast({
        title: 'Camera error',
        description: 'Unable to access camera. Please check permissions.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectFromGallery = async () => {
    try {
      setIsLoading(true);
      const image = await CapacitorCamera.getPhoto({
        quality: 90,
        allowEditing: true,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos,
      });
      
      setSelectedImage(image.dataUrl || null);
      toast({
        title: 'Photo selected',
        description: 'Your photo has been successfully selected from gallery.',
      });
    } catch (error) {
      console.error('Error selecting photo:', error);
      toast({
        title: 'Gallery error',
        description: 'Unable to access gallery. Please check permissions.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddTag = () => {
    if (currentTag.trim() && !formData.tags.includes(currentTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, currentTag.trim()]
      }));
      setCurrentTag('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.category || !selectedImage) {
      toast({
        title: 'Missing information',
        description: 'Please fill in the required fields and add a photo.',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.color) {
      toast({
        title: 'Missing color',
        description: 'Please select a primary color for your clothing item.',
        variant: 'destructive',
      });
      return;
    }

    // Ensure we have either a style or tags
    const hasStyle = formData.style && formData.style.trim() !== '';
    const hasTags = formData.tags.length > 0;
    
    if (!hasStyle && !hasTags) {
      toast({
        title: 'Missing style information',
        description: 'Please select a style or add at least one tag.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Convert data URL to File object
      const response = await fetch(selectedImage);
      const blob = await response.blob();
      const imageFile = new File([blob], `clothing-${Date.now()}.jpg`, { type: 'image/jpeg' });

      // Prepare item data for API
      const itemData = {
        name: formData.name,
        category: formData.category.toLowerCase(),
        subcategory: formData.category,
        brand: formData.brand,
        size: formData.size,
        primary_color: formData.color,
        secondary_colors: [],
        pattern: 'solid',
        material: '',
        style_tags: hasTags ? formData.tags : (hasStyle ? [formData.style] : ['casual']),
        season: ['spring', 'summer', 'fall', 'winter'],
        weather_conditions: ['sunny', 'cloudy', 'rainy'],
        care_instructions: formData.notes,
        washing_temperature: undefined,
        dry_clean_only: false,
        purchase_date: formData.purchaseDate || undefined,
        price: formData.price ? parseFloat(formData.price) : undefined
      };

      // Call the API
      const result = await api.addClothingItem(itemData, imageFile);
      
      if (result.success) {
        toast({
          title: 'Item added successfully! 🎉',
          description: 'Your clothing item has been saved to your wardrobe.',
        });
        
        navigate('/wardrobe');
      } else {
        throw new Error(result.error || 'Failed to save item');
      }
    } catch (error) {
      console.error('Error saving item:', error);
      toast({
        title: 'Save failed',
        description: error instanceof Error ? error.message : 'Unable to save the item. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="md:ml-64 p-6">
        <div className="max-w-2xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/wardrobe')}
                className="p-2"
              >
                <ArrowLeft className="w-4 h-4" />
              </Button>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Add New Item</h1>
                <p className="text-muted-foreground">Add a new clothing item to your wardrobe</p>
              </div>
            </div>
          </div>

          {/* Photo Section */}
          <div className="neomorphic-card p-6 mb-6">
            <Label className="text-lg font-semibold mb-4 block">Photo *</Label>
            
            {selectedImage ? (
              <div className="relative">
                <img 
                  src={selectedImage} 
                  alt="Selected clothing item" 
                  className="w-full max-w-sm mx-auto rounded-lg shadow-lg"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => setSelectedImage(null)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <div className="border-2 border-dashed border-muted-foreground rounded-lg p-8 text-center">
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <ImageIcon className="w-16 h-16 text-muted-foreground" />
                  </div>
                  <p className="text-muted-foreground mb-4">
                    Add a photo of your clothing item
                  </p>
                  <div className="flex flex-col sm:flex-row gap-4 justify-center">
                    <Button
                      onClick={handleTakePhoto}
                      disabled={isLoading}
                      className="flex items-center gap-2"
                    >
                      <Camera className="w-4 h-4" />
                      Take Photo
                    </Button>
                    <Button
                      onClick={handleSelectFromGallery}
                      disabled={isLoading}
                      variant="outline"
                      className="flex items-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Choose from Gallery
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Form Fields */}
          <div className="neomorphic-card p-6 space-y-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Item Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., White Cotton Shirt"
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">Category *</Label>
                  <Select value={formData.category} onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(category => (
                        <SelectItem key={category} value={category}>{category}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="color">Color</Label>
                  <Select value={formData.color} onValueChange={(value) => setFormData(prev => ({ ...prev, color: value }))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select color" />
                    </SelectTrigger>
                    <SelectContent>
                      {colors.map(color => (
                        <SelectItem key={color} value={color}>{color}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="brand">Brand</Label>
                  <Input
                    id="brand"
                    value={formData.brand}
                    onChange={(e) => setFormData(prev => ({ ...prev, brand: e.target.value }))}
                    placeholder="e.g., Zara, H&M"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="size">Size</Label>
                  <Select value={formData.size} onValueChange={(value) => setFormData(prev => ({ ...prev, size: value }))}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Select size" />
                    </SelectTrigger>
                    <SelectContent>
                      {sizes.map(size => (
                        <SelectItem key={size} value={size}>{size}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="style">Style</Label>
                <Select value={formData.style} onValueChange={(value) => setFormData(prev => ({ ...prev, style: value }))}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Select style" />
                  </SelectTrigger>
                  <SelectContent>
                    {styles.map(style => (
                      <SelectItem key={style} value={style}>{style}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Tags */}
              <div>
                <Label htmlFor="tags">Tags</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    id="tags"
                    value={currentTag}
                    onChange={(e) => setCurrentTag(e.target.value)}
                    placeholder="Add tags..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddTag();
                      }
                    }}
                  />
                  <Button type="button" onClick={handleAddTag} variant="outline">
                    Add
                  </Button>
                </div>
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map(tag => (
                      <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => handleRemoveTag(tag)}>
                        {tag} <X className="w-3 h-3 ml-1" />
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                  placeholder="Additional notes about this item..."
                  rows={3}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="purchaseDate">Purchase Date</Label>
                  <Input
                    id="purchaseDate"
                    type="date"
                    value={formData.purchaseDate}
                    onChange={(e) => setFormData(prev => ({ ...prev, purchaseDate: e.target.value }))}
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="price">Price</Label>
                  <Input
                    id="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0.00"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8">
            <Button
              variant="outline"
              onClick={() => navigate('/wardrobe')}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={isLoading}
              className="flex-1 bg-primary text-primary-foreground"
            >
              <Save className="w-4 h-4 mr-2" />
              {isLoading ? 'Saving...' : 'Save Item'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AddClothingItem;