"use client";

import * as React from "react";
import { useLocale } from "next-intl";
import { useTheme } from "next-themes";
import { appConfig, themes, type ThemeName } from "@/config/app.config";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { FileUploader } from "@/components/file-uploader";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { AvatarCircles } from "@/components/ui/avatar-circles";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Calendar } from "@/components/ui/calendar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarTrigger,
} from "@/components/ui/menubar";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@/components/ui/navigation-menu";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { ShineBorder } from "@/components/ui/shine-border";
import { Toggle } from "@/components/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { WordRotate } from "@/components/ui/word-rotate";
import { Bar, BarChart, XAxis } from "recharts";
import { Bold, Italic, Underline } from "lucide-react";

const chartData = [
  { month: "Jan", total: 120 },
  { month: "Feb", total: 190 },
  { month: "Mar", total: 140 },
  { month: "Apr", total: 260 },
  { month: "May", total: 220 },
];

const chartConfig = {
  total: { label: "Total", color: "var(--chart-1)" },
} satisfies ChartConfig;

function Section({
  name,
  children,
}: {
  name: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-10">
      <h2 className="mb-4 border-b pb-2 font-mono text-sm text-muted-foreground">
        {name}
      </h2>
      {children}
    </section>
  );
}

/**
 * Dev-only brand-theme previewer: swaps the .theme-* class on <html> so
 * every demo below recolors instantly. Preview only; the real theme is
 * appConfig.theme, applied by the locale layout.
 */
function ThemePreview() {
  const { theme: mode, setTheme: setMode } = useTheme();
  const [active, setActive] = React.useState<ThemeName>(appConfig.theme);

  function applyTheme(name: ThemeName) {
    const root = document.documentElement;
    for (const t of themes) root.classList.remove(`theme-${t}`);
    if (name !== "neutral") root.classList.add(`theme-${name}`);
    setActive(name);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {themes.map((name) => (
        <Button
          key={name}
          size="sm"
          variant={active === name ? "default" : "outline"}
          onClick={() => applyTheme(name)}
        >
          {name}
        </Button>
      ))}
      <Button
        size="sm"
        variant="ghost"
        onClick={() => setMode(mode === "dark" ? "light" : "dark")}
      >
        light/dark
      </Button>
      {active === appConfig.theme ? (
        <Badge variant="secondary">appConfig.theme</Badge>
      ) : (
        <Badge variant="outline">preview only</Badge>
      )}
    </div>
  );
}

/** Interactive demos. Component names are proper nouns, not translated. */
export function GalleryClient() {
  const locale = useLocale();
  const [date, setDate] = React.useState<Date | undefined>(undefined);

  return (
    <div>
      <Section name="brand themes (appConfig.theme)">
        <ThemePreview />
      </Section>

      <Section name="button variants">
        <div className="flex flex-wrap gap-2">
          <Button>default</Button>
          <Button variant="secondary">secondary</Button>
          <Button variant="outline">outline</Button>
          <Button variant="ghost">ghost</Button>
          <Button variant="destructive">destructive</Button>
          <Button disabled>disabled</Button>
        </div>
      </Section>

      <Section name="practical form controls">
        <div className="grid max-w-2xl gap-5 rounded-xl border p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="gallery-input">input</Label>
            <Input id="gallery-input" placeholder="name@example.com" dir="ltr" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="gallery-select">select</Label>
            <Select defaultValue="pro">
              <SelectTrigger id="gallery-select" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="free">free</SelectItem>
                <SelectItem value="pro">pro</SelectItem>
                <SelectItem value="business">business</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="gallery-textarea">textarea</Label>
            <Textarea id="gallery-textarea" placeholder="textarea" />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox defaultChecked />
            checkbox
          </label>
          <label className="flex items-center gap-2 text-sm">
            <Switch defaultChecked />
            switch
          </label>
        </div>
      </Section>

      <Section name="tabs">
        <Tabs defaultValue="overview" className="max-w-lg">
          <TabsList>
            <TabsTrigger value="overview">overview</TabsTrigger>
            <TabsTrigger value="activity">activity</TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="rounded-lg border p-4 text-sm">
            overview
          </TabsContent>
          <TabsContent value="activity" className="rounded-lg border p-4 text-sm">
            activity
          </TabsContent>
        </Tabs>
      </Section>

      <Section name="progress / skeleton">
        <div className="max-w-lg space-y-5 rounded-xl border p-5">
          <Progress value={68} />
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        </div>
      </Section>

      <Section name="table">
        <div className="max-w-2xl overflow-x-auto rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>plan</TableHead>
                <TableHead>status</TableHead>
                <TableHead className="text-end">users</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow>
                <TableCell>free</TableCell>
                <TableCell><Badge variant="secondary">active</Badge></TableCell>
                <TableCell className="text-end">128</TableCell>
              </TableRow>
              <TableRow>
                <TableCell>pro</TableCell>
                <TableCell><Badge>active</Badge></TableCell>
                <TableCell className="text-end">42</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section name="private file uploader">
        <div className="max-w-xl">
          <FileUploader folder="gallery" maxFiles={2} />
        </div>
      </Section>
      <Section name="alert-dialog">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline">alert-dialog</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>alert-dialog</AlertDialogTitle>
              <AlertDialogDescription>
                Buttons should sit at the inline-end side.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction>Continue</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Section>

      <Section name="breadcrumb">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Home</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#">Library</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Data</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      </Section>

      <Section name="calendar">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          className="rounded-lg border"
        />
      </Section>

      <Section name="chart (kept LTR by design, labels translate)">
        <div dir="ltr">
          <ChartContainer config={chartConfig} className="h-48 w-full">
            <BarChart accessibilityLayer data={chartData}>
              <XAxis dataKey="month" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="total" fill="var(--color-total)" radius={4} />
            </BarChart>
          </ChartContainer>
        </div>
      </Section>

      <Section name="collapsible">
        <Collapsible className="w-64">
          <CollapsibleTrigger asChild>
            <Button variant="outline" size="sm">
              collapsible
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 rounded-md border p-3 text-sm">
            Hidden content revealed.
          </CollapsibleContent>
        </Collapsible>
      </Section>

      <Section name="command">
        <Command className="max-w-md rounded-lg border">
          <CommandInput placeholder="Search..." />
          <CommandList>
            <CommandEmpty>No results.</CommandEmpty>
            <CommandGroup heading="Suggestions">
              <CommandItem>Dashboard</CommandItem>
              <CommandItem>Settings</CommandItem>
              <CommandItem>Billing</CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </Section>

      <Section name="context-menu">
        <ContextMenu>
          <ContextMenuTrigger className="flex h-24 w-64 items-center justify-center rounded-md border border-dashed text-sm">
            Right click here
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem>Profile</ContextMenuItem>
            <ContextMenuItem>Billing</ContextMenuItem>
            <ContextMenuItem>Team</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </Section>

      <Section name="drawer (bottom, direction-agnostic)">
        <Drawer>
          <DrawerTrigger asChild>
            <Button variant="outline">drawer</Button>
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>drawer</DrawerTitle>
              <DrawerDescription>Slides from the bottom.</DrawerDescription>
            </DrawerHeader>
          </DrawerContent>
        </Drawer>
      </Section>

      <Section name="hover-card">
        <HoverCard>
          <HoverCardTrigger asChild>
            <Button variant="link">hover-card</Button>
          </HoverCardTrigger>
          <HoverCardContent>Peek content on hover.</HoverCardContent>
        </HoverCard>
      </Section>

      <Section name="input-otp (digits stay LTR)">
        <InputOTP maxLength={6}>
          <InputOTPGroup>
            <InputOTPSlot index={0} />
            <InputOTPSlot index={1} />
            <InputOTPSlot index={2} />
          </InputOTPGroup>
          <InputOTPSeparator />
          <InputOTPGroup>
            <InputOTPSlot index={3} />
            <InputOTPSlot index={4} />
            <InputOTPSlot index={5} />
          </InputOTPGroup>
        </InputOTP>
      </Section>

      <Section name="menubar">
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>New</MenubarItem>
              <MenubarItem>Open</MenubarItem>
              <MenubarSeparator />
              <MenubarItem>Exit</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
          <MenubarMenu>
            <MenubarTrigger>Edit</MenubarTrigger>
            <MenubarContent>
              <MenubarItem>Undo</MenubarItem>
              <MenubarItem>Redo</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
      </Section>

      <Section name="navigation-menu">
        <NavigationMenu>
          <NavigationMenuList>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Products</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-64 gap-2 p-2">
                  <li>
                    <NavigationMenuLink href="#">Analytics</NavigationMenuLink>
                  </li>
                  <li>
                    <NavigationMenuLink href="#">Automation</NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            <NavigationMenuItem>
              <NavigationMenuTrigger>Company</NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="grid w-64 gap-2 p-2">
                  <li>
                    <NavigationMenuLink href="#">About</NavigationMenuLink>
                  </li>
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
          </NavigationMenuList>
        </NavigationMenu>
      </Section>

      <Section name="pagination">
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious href="#" />
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#">1</PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationLink href="#" isActive>
                2
              </PaginationLink>
            </PaginationItem>
            <PaginationItem>
              <PaginationEllipsis />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext href="#" />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </Section>

      <Section name="resizable">
        <ResizablePanelGroup
          orientation="horizontal"
          className="max-w-md rounded-lg border"
        >
          <ResizablePanel defaultSize={50}>
            <div className="flex h-24 items-center justify-center text-sm">
              One
            </div>
          </ResizablePanel>
          <ResizableHandle withHandle />
          <ResizablePanel defaultSize={50}>
            <div className="flex h-24 items-center justify-center text-sm">
              Two
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </Section>

      <Section name="toggle / toggle-group">
        <div className="flex items-center gap-4">
          <Toggle aria-label="Bold">
            <Bold className="size-4" />
          </Toggle>
          <ToggleGroup type="multiple" variant="outline">
            <ToggleGroupItem value="bold" aria-label="Bold">
              <Bold className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="italic" aria-label="Italic">
              <Italic className="size-4" />
            </ToggleGroupItem>
            <ToggleGroupItem value="underline" aria-label="Underline">
              <Underline className="size-4" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
      </Section>

      <Section name="aspect-ratio">
        <div className="w-64">
          <AspectRatio
            ratio={16 / 9}
            className="flex items-center justify-center rounded-md bg-muted text-sm"
          >
            16:9
          </AspectRatio>
        </div>
      </Section>

      <Section name="avatar-circles">
        <AvatarCircles
          numPeople={99}
          avatarUrls={[
            { imageUrl: "/globe.svg", profileUrl: "#" },
            { imageUrl: "/window.svg", profileUrl: "#" },
            { imageUrl: "/file.svg", profileUrl: "#" },
          ]}
        />
      </Section>

      <Section name="shine-border">
        <ShineBorder color={["#A07CFE", "#FE8FB5", "#FFBE7B"]}>
          <span className="text-sm">shine-border</span>
        </ShineBorder>
      </Section>

      <Section name="word-rotate">
        <div className="text-2xl font-bold">
          <WordRotate
            words={
              locale === "ar"
                ? ["أسرع", "أذكى", "أجمل"]
                : ["Faster", "Smarter", "Prettier"]
            }
          />
        </div>
      </Section>

      <Section name="progressive-blur (logical start/end)">
        <div className="relative h-24 w-64 overflow-hidden rounded-md border">
          <div className="flex h-full items-center justify-center text-sm">
            Content under blur
          </div>
          <ProgressiveBlur
            direction="end"
            className="pointer-events-none absolute inset-y-0 end-0 w-24"
          />
        </div>
      </Section>
    </div>
  );
}
