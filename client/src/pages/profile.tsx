import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Calendar, 
  Clock, 
  Shield, 
  Settings, 
  Save,
  Edit3,
  Eye,
  EyeOff,
  Camera,
  Building2,
  Briefcase,
  DollarSign,
  FileText,
  Bell,
  Lock,
  Globe,
  Smartphone,
  Upload,
  X,
  Image as ImageIcon
} from "lucide-react";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";

interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  role: string;
  workplaceId: number;
  authProvider: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

interface Employee {
  id: number;
  userId?: number;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  emergencyContact?: string;
  employmentType: string;
  hourlyRate?: string;
  weeklyHours: number;
  profilePhoto?: string;
  clockInPin?: string;
  position: string;
  department?: string;
  startDate: string;
  isActive: boolean;
  availabilityData?: any;
}

interface Workplace {
  id: number;
  name: string;
  address?: string;
  phone?: string;
  email?: string;
  industry: string;
}

export default function Profile() {
  const { user, login } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch user details
  const { data: userDetails } = useQuery({
    queryKey: [`/api/users/${user?.id}`],
    enabled: !!user?.id,
  });

  // Fetch employee details if user is linked to employee
  const { data: employeeDetails } = useQuery({
    queryKey: [`/api/employees`],
    select: (data: Employee[]) => data.find(emp => emp.userId === user?.id),
    enabled: !!user?.id,
  });

  // Fetch workplace details
  const { data: workplace } = useQuery({
    queryKey: [`/api/workplaces/${user?.workplaceId}`],
    enabled: !!user?.workplaceId,
  });

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    emergencyContact: "",
    clockInPin: "",
    profilePicture: "",
  });

  useEffect(() => {
    if (userDetails || employeeDetails) {
      setFormData({
        firstName: userDetails?.firstName || employeeDetails?.firstName || "",
        lastName: userDetails?.lastName || employeeDetails?.lastName || "",
        email: userDetails?.email || "",
        phone: employeeDetails?.phone || "",
        address: employeeDetails?.address || "",
        emergencyContact: employeeDetails?.emergencyContact || "",
        clockInPin: employeeDetails?.clockInPin || "",
        profilePicture: userDetails?.profilePicture || employeeDetails?.profilePhoto || "",
      });
    }
  }, [userDetails, employeeDetails]);

  // Handle file selection
  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Invalid File Type",
          description: "Please select an image file (PNG, JPG, etc.)",
          variant: "destructive",
        });
        return;
      }

      // Check file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File Too Large",
          description: "Please select an image smaller than 5MB",
          variant: "destructive",
        });
        return;
      }

      setImageFile(file);
      
      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Handle photo upload
  const handlePhotoUpload = () => {
    fileInputRef.current?.click();
  };

  // Handle remove photo
  const handleRemovePhoto = () => {
    setPreviewImage(null);
    setImageFile(null);
    setFormData({ ...formData, profilePicture: "" });
  };

  // Convert image to base64 for storage
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  };

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: async (data: any) => {
      let profilePictureData = data.profilePicture;
      
      // If there's a new image file, convert it to base64
      if (imageFile) {
        profilePictureData = await convertToBase64(imageFile);
      }

      // Update user details
      await apiRequest(`/api/users/${user?.id}`, "PUT", {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        profilePicture: profilePictureData,
      });

      // Update employee details if employee record exists
      if (employeeDetails?.id) {
        await apiRequest(`/api/employees/${employeeDetails.id}`, "PUT", {
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
          address: data.address,
          emergencyContact: data.emergencyContact,
          clockInPin: data.clockInPin,
          profilePhoto: profilePictureData,
        });
      }

      return { ...data, profilePicture: profilePictureData };
    },
    onSuccess: (data) => {
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
      
      // Update auth context with new user data
      if (user) {
        login({
          ...user,
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          profilePicture: data.profilePicture,
        });
      }
      
      setIsEditing(false);
      setPreviewImage(null);
      setImageFile(null);
      queryClient.invalidateQueries({ queryKey: [`/api/users/${user?.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/employees`] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update profile.",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    updateProfileMutation.mutate(formData);
  };

  const handleCancel = () => {
    setIsEditing(false);
    setPreviewImage(null);
    setImageFile(null);
    // Reset form data
    setFormData({
      firstName: userDetails?.firstName || employeeDetails?.firstName || "",
      lastName: userDetails?.lastName || employeeDetails?.lastName || "",
      email: userDetails?.email || "",
      phone: employeeDetails?.phone || "",
      address: employeeDetails?.address || "",
      emergencyContact: employeeDetails?.emergencyContact || "",
      clockInPin: employeeDetails?.clockInPin || "",
      profilePicture: userDetails?.profilePicture || employeeDetails?.profilePhoto || "",
    });
  };

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case "super_admin": return "Super Admin";
      case "workspace_admin": return "Workspace Admin";
      case "manager": return "Manager";
      case "employee": return "Employee";
      default: return "Unknown";
    }
  };

  const getEmploymentTypeDisplayName = (type: string) => {
    switch (type) {
      case "full-time": return "Full-time";
      case "part-time": return "Part-time";
      case "casual": return "Casual";
      default: return type;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-AU", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    return `${firstName?.[0] || ""}${lastName?.[0] || ""}`.toUpperCase() || "U";
  };

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 overflow-auto">
        <div className="p-6 max-w-4xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Profile</h1>
              <p className="text-muted-foreground">Manage your personal information and preferences</p>
            </div>
            <div className="flex items-center gap-2">
              {isEditing ? (
                <>
                  <Button
                    variant="outline"
                    onClick={handleCancel}
                    disabled={updateProfileMutation.isPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleSave}
                    disabled={updateProfileMutation.isPending}
                  >
                    <Save className="h-4 w-4 mr-2" />
                    Save Changes
                  </Button>
                </>
              ) : (
                <Button onClick={() => setIsEditing(true)}>
                  <Edit3 className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
          </div>

          {/* Profile Overview Card */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Avatar className="h-20 w-20">
                    <AvatarImage src={previewImage || formData.profilePicture} />
                    <AvatarFallback className="text-lg">
                      {getInitials(formData.firstName, formData.lastName)}
                    </AvatarFallback>
                  </Avatar>
                  {isEditing && (
                    <div className="absolute -bottom-2 -right-2 flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-8 w-8 p-0 rounded-full"
                        onClick={handlePhotoUpload}
                      >
                        <Camera className="h-4 w-4" />
                      </Button>
                      {(previewImage || formData.profilePicture) && (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          className="h-8 w-8 p-0 rounded-full"
                          onClick={handleRemovePhoto}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-1 flex-1">
                  <h2 className="text-2xl font-bold">
                    {formData.firstName && formData.lastName
                      ? `${formData.firstName} ${formData.lastName}`
                      : user?.username || "User"}
                  </h2>
                  <p className="text-muted-foreground">{employeeDetails?.position || "User"}</p>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">
                      <Shield className="h-3 w-3 mr-1" />
                      {getRoleDisplayName(user?.role || "")}
                    </Badge>
                    {employeeDetails?.employmentType && (
                      <Badge variant="secondary">
                        <Briefcase className="h-3 w-3 mr-1" />
                        {getEmploymentTypeDisplayName(employeeDetails.employmentType)}
                      </Badge>
                    )}
                  </div>
                  {isEditing && (
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePhotoUpload}
                        className="text-sm"
                      >
                        <Upload className="h-4 w-4 mr-2" />
                        Upload Photo
                      </Button>
                    </div>
                  )}
                </div>
              </div>
              
              {/* Hidden file input */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </CardContent>
          </Card>

          {/* Profile Details Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="personal">Personal</TabsTrigger>
              <TabsTrigger value="work">Work Info</TabsTrigger>
              <TabsTrigger value="security">Security</TabsTrigger>
              <TabsTrigger value="preferences">Preferences</TabsTrigger>
            </TabsList>

            {/* Personal Information Tab */}
            <TabsContent value="personal" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Personal Information
                  </CardTitle>
                  <CardDescription>
                    Your basic personal details and contact information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstName">First Name</Label>
                      <Input
                        id="firstName"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="lastName">Last Name</Label>
                      <Input
                        id="lastName"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      disabled={!isEditing}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input
                      id="phone"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      disabled={!isEditing}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      disabled={!isEditing}
                      rows={3}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="emergencyContact">Emergency Contact</Label>
                    <Input
                      id="emergencyContact"
                      value={formData.emergencyContact}
                      onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                      disabled={!isEditing}
                      placeholder="Name and phone number"
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Work Information Tab */}
            <TabsContent value="work" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Work Information
                  </CardTitle>
                  <CardDescription>
                    Your employment details and workplace information
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Position</Label>
                      <Input value={employeeDetails?.position || "N/A"} disabled />
                    </div>
                    <div className="space-y-2">
                      <Label>Department</Label>
                      <Input value={employeeDetails?.department || "N/A"} disabled />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Employment Type</Label>
                      <Input 
                        value={employeeDetails?.employmentType ? getEmploymentTypeDisplayName(employeeDetails.employmentType) : "N/A"} 
                        disabled 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Weekly Hours</Label>
                      <Input value={employeeDetails?.weeklyHours || "N/A"} disabled />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Hourly Rate</Label>
                      <Input 
                        value={employeeDetails?.hourlyRate ? `$${employeeDetails.hourlyRate}` : "N/A"} 
                        disabled 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Start Date</Label>
                      <Input 
                        value={employeeDetails?.startDate ? formatDate(employeeDetails.startDate) : "N/A"} 
                        disabled 
                      />
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-2">
                    <Label>Workplace</Label>
                    <div className="p-3 border rounded-lg bg-muted/50">
                      <div className="font-medium">{workplace?.name || "N/A"}</div>
                      {workplace?.address && (
                        <div className="text-sm text-muted-foreground mt-1">
                          <MapPin className="h-3 w-3 inline mr-1" />
                          {workplace.address}
                        </div>
                      )}
                      {workplace?.phone && (
                        <div className="text-sm text-muted-foreground">
                          <Phone className="h-3 w-3 inline mr-1" />
                          {workplace.phone}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Security Tab */}
            <TabsContent value="security" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Lock className="h-5 w-5" />
                    Security & Authentication
                  </CardTitle>
                  <CardDescription>
                    Manage your security settings and authentication methods
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input value={user?.username || "N/A"} disabled />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Authentication Provider</Label>
                    <div className="flex items-center gap-2">
                      <Badge variant={userDetails?.authProvider === "google" ? "default" : "secondary"}>
                        {userDetails?.authProvider === "google" ? (
                          <>
                            <Globe className="h-3 w-3 mr-1" />
                            Google
                          </>
                        ) : (
                          <>
                            <Mail className="h-3 w-3 mr-1" />
                            Local
                          </>
                        )}
                      </Badge>
                    </div>
                  </div>
                  
                  {employeeDetails?.clockInPin && (
                    <div className="space-y-2">
                      <Label htmlFor="clockInPin">Clock-in PIN</Label>
                      <div className="flex items-center gap-2">
                        <Input
                          id="clockInPin"
                          type={showPin ? "text" : "password"}
                          value={formData.clockInPin}
                          onChange={(e) => setFormData({ ...formData, clockInPin: e.target.value })}
                          disabled={!isEditing}
                          maxLength={4}
                          placeholder="4-digit PIN"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setShowPin(!showPin)}
                        >
                          {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <Separator />
                  
                  <div className="space-y-2">
                    <Label>Account Status</Label>
                    <div className="flex items-center gap-2">
                      <Badge variant={userDetails?.isActive ? "default" : "destructive"}>
                        {userDetails?.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Last Login</Label>
                    <Input 
                      value={userDetails?.lastLoginAt ? formatDate(userDetails.lastLoginAt) : "Never"} 
                      disabled 
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Account Created</Label>
                    <Input 
                      value={userDetails?.createdAt ? formatDate(userDetails.createdAt) : "N/A"} 
                      disabled 
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Preferences Tab */}
            <TabsContent value="preferences" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-5 w-5" />
                    Preferences
                  </CardTitle>
                  <CardDescription>
                    Customize your application preferences and settings
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="text-center py-8">
                    <Settings className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="font-medium mb-2">Preferences Coming Soon</h3>
                    <p className="text-sm text-muted-foreground">
                      User preferences and customization options will be available in a future update.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
      <MobileNav />
    </div>
  );
}