import { useState, useMemo, useEffect, useRef, Children } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ChevronLeft, ChevronRight, Search, MoreVertical, AlertTriangle, ChevronDown, Check, X, Pencil, CheckCircle, XCircle, Download, Trash2, Eye, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import moment from "moment-timezone";
import { UserAvatar } from "./user-avatar";
import { Skeleton } from "./skeleton";
import { PaySlipModal } from "../payroll/PaySlipModal";

interface Column {
  key: string;
  header: string;
  format?: "currency" | "date" | "time" | "number" | "percentage" | "color";
  className?: string;
  utils?: string[];
  maxLength?: number;
}

interface Tab {
  value: string;
  label: string;
}

interface DataTableProps {
  columns: Column[];
  data: any[];
  searchable?: boolean;
  searchPlaceholder?: string;
  pageSize?: number;
  timeZone: string;
  handleEdit?: any;
  handleDelete?: any;
  handleApprove?: any;
  handleReject?: any;
  enableAccordion?: boolean;
  childrenKey?: string;
  isTabs?: boolean;
  tabs?: Tab[];
  tabFilterKey?: string;
  isLoading?:boolean;
  showPayrollSlip?:boolean;
  handleView?: any;
  handleExport?: any;
  taxEnabled?:boolean;
  onRowClick?: (row: any) => void;
  rowClassName?: string;
}

export function DataTable({
  columns,
  data,
  searchable = false,
  searchPlaceholder = "Search...",
  pageSize = 10,
  timeZone,
  handleEdit,
  handleDelete,
  handleApprove,
  handleReject,
  enableAccordion = false,
  childrenKey = "children",
  isTabs = false,
  tabs = [],
  tabFilterKey = "status",
  isLoading=false,
  showPayrollSlip=false,
  handleView,
  handleExport,
  taxEnabled=true,
  onRowClick,
  rowClassName
}: DataTableProps) {

  const ACTION_CONFIG: Record<string, any> = {
    view: {
      icon: Eye,
      label: "View",
      hover: "hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-900/20 dark:hover:text-indigo-400",
      star: true,
    },
    update: {
      icon: Pencil,
      label: "Update",
      hover: "hover:bg-amber-50 hover:text-amber-700 dark:hover:bg-amber-900/20 dark:hover:text-amber-400",
      star: false,
    },
    delete: {
      icon: Trash2,
      label: "Delete",
      hover: "hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-900/20 dark:hover:text-red-400",
      star: false,
    },
    export: {
      icon: Download,
      label: "Export",
      hover: "hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-900/20 dark:hover:text-emerald-400",
    },
    approve: {
      icon: CheckCircle,
      label: "Approve",
      hover: "hover:bg-emerald-50 hover:text-emerald-700",
    },
    reject: {
      icon: XCircle,
      label: "Reject",
      hover: "hover:bg-red-50 hover:text-red-700",
    },
  };


  const [currentPage, setCurrentPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<any>(null);
  const [expandedRowId, setExpandedRowId] = useState<string | number | null>(null);
  const [activeTab, setActiveTab] = useState<string>(tabs[0]?.value || "all");
  const menuRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuRef.current && 
        !menuRef.current.contains(e.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(e.target as Node)
      ) {
        setOpenMenuIndex(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleAccordion = (rowId: string | number) => {
    setExpandedRowId(expandedRowId === rowId ? null : rowId);
  };

  const filteredData = useMemo(() => {
    let filtered = data;

    if (isTabs && activeTab !== "all") {
      filtered = filtered.filter((row) => 
        row[tabFilterKey]?.toLowerCase() === activeTab.toLowerCase()
      );
    }

    if (searchable && searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((row) =>
        Object.values(row).some((value) =>
          value?.toString().toLowerCase().includes(term)
        )
      );
    }

    filtered.sort((a, b) => {
      const dateA = new Date(b.updatedAt || 0).getTime();
      const dateB = new Date(a.updatedAt || 0).getTime();
      return dateA - dateB;
    });

    return filtered;
  }, [data, searchTerm, searchable, activeTab, isTabs, tabFilterKey]);

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredData.slice(startIndex, startIndex + pageSize);
  }, [filteredData, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredData.length / pageSize);

  const confirmDelete = () => {
    if (handleDelete && itemToDelete) {
      handleDelete(itemToDelete.id);
    }
    setDeleteDialogOpen(false);
    setItemToDelete(null);
  };

  const formatValue = (value: any, format?: string) => {
    if (!value) return "-";
    switch (format) {
      case "currency":
        return new Intl.NumberFormat("en-AU", {
          style: "currency",
          currency: "AUD",
        }).format(value);
      case "date":
        return moment.tz(value, timeZone).format("DD/MM/YYYY");
      case "time":
        return moment.tz(value, timeZone).format("hh:mm A");
      case "number":
        return Number(value).toFixed(2);
      case "percentage":
        return `${value}%`;
      default:
        return value;
    }
  };

const getStatusBadge = (status: string) => {
  const statusColors: Record<string, string> = {
    approved: "bg-emerald-100 text-emerald-700 border-emerald-200",
    pending: "bg-amber-100 text-amber-700 border-amber-200",
    rejected: "bg-red-100 text-red-700 border-red-200",
    active: "bg-blue-100 text-blue-700 border-blue-200",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
    on_break: "bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400 dark:border-orange-800",
    };

    const colorClass =
      statusColors[status?.toLowerCase()] || "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700";
   const lowerStatus = status?.toLowerCase();
  
  // Capitalize first letter (handle underscores too)
  const formattedStatus = lowerStatus
    ? lowerStatus
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ")
    : "";
  return (
    <span
      className={cn(
        "px-3 py-1 rounded-full text-xs font-semibold border inline-flex items-center",
        colorClass
      )}
    >
      {formattedStatus}
    </span>
  );
};


  const extractColorName = (colorClasses: string) => {
    const match = colorClasses.match(/(?:bg|text)-(\w+)-/);
    return match ? match[1] : 'gray';
  };

  const getColorBadge = (colorClasses: string) => {
    const colorName = extractColorName(colorClasses);
    
    return (
      <span
        className={cn(
          "px-3 py-1 rounded-full text-xs font-semibold border inline-flex items-center capitalize",
          colorClasses
        )}
      >
        {colorName}
      </span>
    );
  };

  const truncateText = (text: string, maxLength: number) => {
    if (!text || text.toString().length <= maxLength) {
      return { truncated: text, needsTooltip: false };
    }
    return {
      truncated: text.toString().substring(0, maxLength) + '...',
      needsTooltip: true,
      original: text
    };
  };

  const renderCellValue = (row: any, column: Column, rowIndex: number, isFirstColumn: boolean) => {
    const value = row[column.key];
    const formattedValue = formatValue(value, column.format);
    const maxLength = column.maxLength || 50;
    const { truncated, needsTooltip, original } = truncateText(formattedValue, maxLength);

    const content = needsTooltip ? (
      <TooltipProvider>
        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <span className="cursor-help">{truncated}</span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs bg-gray-900 text-white border-gray-700" side="top">
            <p className="text-sm">{original}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ) : formattedValue;

    if (column.key === "status" && typeof value === "string") {
      return getStatusBadge(value);
    }

    if (column.format === "color" && typeof value === "string") {
      return getColorBadge(value);
    }

    if (column.key === "action" && Array.isArray(column.utils)) {
      const shouldOpenUpward = rowIndex >= paginatedData.length - 2;
      const isOpen = openMenuIndex === rowIndex;
      
      return (
        <div className="relative">
          <Button
            ref={isOpen ? buttonRef : null}
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenuIndex(isOpen ? null : rowIndex);
            }}
            className="hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors rounded-lg"
          >
            <MoreVertical className="h-4 w-4 text-gray-600 dark:text-gray-400" />
          </Button>

          {isOpen && (
            <div
              ref={menuRef}
              className={cn(
                "fixed min-w-[130px] rounded-xl border bg-white dark:bg-gray-900 shadow-xl z-[9999] translate-x-[-30%] ",
                shouldOpenUpward ? "translate-y-[-100%]" : "translate-y-0"
              )}
             
            >

              <div className="py-1">  
                {column.utils && column.utils.map((util, idx) => {
                  const key = util.toLowerCase();
                  const config = ACTION_CONFIG[key] || {};
                  const Icon = config.icon;

                  return (
                    <button
                      key={util}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();

                        if (key === "update") handleEdit?.(row);
                        else if (key === "delete") {
                          setItemToDelete(row);
                          setDeleteDialogOpen(true);
                        }
                        else if (key === "approve") handleApprove?.(row.id);
                        else if (key === "reject") handleReject?.(row.id);
                        else if (key === "view") handleView?.(row);
                        else if (key === "export") handleExport?.(row);

                        setOpenMenuIndex(null);
                      }}
                      className={cn(
                        "w-full px-4 py-2.5 text-sm select-none flex items-center gap-2",
                        "transition-all duration-150 font-medium text-left",
                        "text-gray-700 dark:text-gray-300",
                        config.hover || "hover:bg-gray-50 dark:hover:bg-gray-800",
                        idx !== column.utils.length - 1 &&
                        "border-b border-gray-100 dark:border-gray-800"
                      )}
                    >
                      {/* Icon */}
                      {Icon && <Icon className="h-4 w-4 shrink-0" />}

                      {/* Label */}
                      <span className="flex items-center gap-1">
                        {config.label || util}

                     
                      </span>
                    </button>
                  );
                })}

              </div>
            </div>
          )}
        </div>
      );
    }

    if(column.key === "requestedBy" || column.key === "employeeName"){
      return (
        <div className="flex items-center gap-2">
          <UserAvatar 
            user={{
              firstName: row?.requestedBy || "",
              profilePicture: row?.profilePhoto || ""
            }}
          />
          {content}
        </div>
      )
    }

    // if (column.key === "leaveAction") {
    //   const isOpen = openMenuIndex === rowIndex;

    //   return (
    //     <div className="relative flex items-center justify-center w-[56px]">
    //       {!isOpen ? (
    //         <TooltipProvider>
    //           <Tooltip delayDuration={100}>
    //             <TooltipTrigger asChild>
    //               <button
    //                 ref={buttonRef}
    //                 onClick={(e) => {
    //                   e.stopPropagation();
    //                   setOpenMenuIndex(rowIndex);
    //                 }}
    //                 className="
    //               p-2 rounded-lg
    //               text-gray-600 dark:text-gray-300
    //               hover:bg-blue-50 hover:text-blue-700
    //               dark:hover:bg-blue-900/20 dark:hover:text-blue-400
    //               transition-all duration-150
    //             "
    //               >
    //                 <Pencil className="h-4 w-4" />
    //               </button>
    //             </TooltipTrigger>
    //             <TooltipContent side="top">
    //               <p>Edit decision</p>
    //             </TooltipContent>
    //           </Tooltip>
    //         </TooltipProvider>
    //       ) : (
    //           <div
    //             ref={menuRef}
    //             className="
    //   fixed z-[9999]
    //   bg-white dark:bg-gray-900
    //   border border-gray-200 dark:border-gray-700
    //   rounded-lg shadow-xl
    //   min-w-[160px]
    // "
              
    //           >
    //             <div className="px-3 py-2 text-[11px] font-medium text-gray-500 uppercase">
    //               Decision
    //             </div>

    //             <button
    //               className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-emerald-50 text-emerald-700"
    //               onClick={() => {
    //                 handleApprove?.(row.id);
    //                 setOpenMenuIndex(null);
    //               }}
    //             >
    //               <Check className="h-4 w-4" />
    //               Approve
    //             </button>

    //             <button
    //               className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-red-50 text-red-700"
    //               onClick={() => {
    //                 handleReject?.(row.id);
    //                 setOpenMenuIndex(null);
    //               }}
    //             >
    //               <X className="h-4 w-4" />
    //               Reject
    //             </button>
    //           </div>


    //       )}
    //     </div>
    //   );
    // }

    if(column.key === "payrollSlipAction" && showPayrollSlip){
      return (
        <PaySlipModal
          record={row}
          period={row.period}
          timeZone={timeZone}
          taxEnabled={taxEnabled}
        />
      )
    }
    if (enableAccordion && isFirstColumn) {
      const hasChildren = row[childrenKey] && row[childrenKey].length > 0;
      const isExpanded = expandedRowId === row.id;

      return (
        <div className="flex items-center gap-2">
          {hasChildren ? (
            <button
              onClick={(e) => {
                e.stopPropagation();
                toggleAccordion(row.id);
              }}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-800 rounded transition-colors"
            >
              {isExpanded ? (
                <ChevronDown className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              ) : (
                <ChevronRight className="h-4 w-4 text-gray-600 dark:text-gray-400" />
              )}
            </button>
          ) : (
            <div className="w-6" />
          )}
          {content}
        </div>
      );
    }

    return content;
  };

  const getChildrenColumns = (children: any[]) => {
    if (!children || children.length === 0) return [];
    
    const firstChild = children[0];
    const childKeys = Object.keys(firstChild).filter(key => !key.startsWith('_'));
    
    return childKeys
  .filter(key => !/id/i.test(key)) // remove keys containing 'id'
  .map(key => ({
    key,
    header: key
      .replace(/([A-Z])/g, ' $1') // add space before capital letters
      .trim()
      .replace(/^./, str => str.toUpperCase()), // capitalize only first letter
  }));
  };

  const renderChildrenAccordion = (row: any) => {
    const children = row[childrenKey];
    if (!children || children.length === 0) return null;

    const childColumns = getChildrenColumns(children);

    return (
      <TableRow className="bg-gray-50/30 dark:bg-gray-900/30">
        <TableCell colSpan={columns.length} className="p-4">
          <div className="bg-white dark:bg-gray-950 rounded-lg border border-gray-200 dark:border-gray-800 overflow-hidden">
            <div className="px-4 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
              <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300  tracking-wide">
                Shifts ({children.length})
              </h4>
            </div>
            
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50 dark:bg-gray-900/50 hover:bg-gray-50/50 dark:hover:bg-gray-900/50">
                    {childColumns.map((col) => (
                      <TableHead 
                        key={col.key}
                        className="font-semibold text-gray-600 dark:text-gray-400 text-xs h-9"
                      >
                        {col.header}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {children.map((child: any, idx: number) => (
                    <TableRow 
                      key={child.id || idx}
                      className="hover:bg-gray-50/50 dark:hover:bg-gray-900/50 border-b border-gray-100 dark:border-gray-800 last:border-b-0"
                    >
                      {childColumns.map((col) => (
                        <TableCell 
                          key={col.key}
                          className="text-sm text-gray-900 dark:text-gray-100 py-2"
                        >
                          {typeof child[col.key] === 'object' 
                            ? JSON.stringify(child[col.key]) 
                            : String(child[col.key] || '-')}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </TableCell>
      </TableRow>
    );
  };

  return (
    <div className="space-y-4">
  <div className={`flex items-center justify-between gap-4`}>
  
           {isTabs && tabs.length > 0 && (
          <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-lg">
            {tabs.map((tab) => (
              <button
                key={tab.value}
                onClick={() => {
                  setActiveTab(tab.value);
                  setCurrentPage(1);
                }}
                className={cn(
                  "px-4 py-2 text-sm font-medium rounded-md transition-all",
                  activeTab === tab.value
                    ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white"
                    : "text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
        {searchable && (
            <div className="relative max-w-sm flex-shrink-0 w-full">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-gray-500" />
              <Input
                placeholder={searchPlaceholder}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 focus:border-blue-500 dark:focus:border-blue-400 focus:ring-2 focus:ring-blue-100 dark:focus:ring-blue-900/30 transition-all"
              />
            </div>
          )}
       
      </div>
    {
        isLoading ? (<div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm bg-white dark:bg-gray-950">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  {columns.map((column) => (
                    <TableHead key={column.key}>{column.header}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {Array.from({ length: 5 }).map((_, index) => (
                  <TableRow key={index}>
                    {columns.map((col, colIndex) => (
                      <TableCell key={colIndex}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div> ): (<div className="rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm bg-white dark:bg-gray-950">
        <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
          <Table>
            <TableHeader className="ssticky top-0 z-10 bg-gray-50 dark:bg-gray-900">
              <TableRow className="bg-gray-50 dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-900 border-b-2 border-gray-200 dark:border-gray-800">
                {columns.map((column) => (
                  <TableHead 
                    key={column.key} 
                    className={cn("font-semibold text-gray-700 dark:text-gray-300 text-xs tracking-wider capitalize",
                      "bg-gray-50 dark:bg-gray-900 backdrop-blur-sm", column.className)}
                  >
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.length > 0 ? (
                paginatedData.map((row, index) => {
                  const isExpanded = expandedRowId === row.id;
                  
                  return (
                    <>
                      <TableRow 
                        key={row.id || index}
                        className={cn(
                          "border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50/50 dark:hover:bg-gray-900/50 transition-colors",
                          onRowClick && "cursor-pointer",
                          rowClassName
                        )}
                        onClick={() => onRowClick?.(row)}
                      >
                        {columns.map((column, colIndex) => (
                          <TableCell 
                            key={column.key} 
                            className={cn("text-gray-900 dark:text-gray-100 py-4", column.className)}
                          >
                            {renderCellValue(row, column, index, colIndex === 0)}
                          </TableCell>
                        ))}
                      </TableRow>
                      
                      {isExpanded && renderChildrenAccordion(row)}
                    </>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={columns.length} className="text-center py-12 text-gray-500">
                    <div className="flex flex-col items-center gap-2">
                      <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        <Search className="h-5 w-5 text-gray-400 dark:text-gray-500" />
                      </div>
                      <p className="font-medium">No data available</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="sticky bottom-0 bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800 px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    {Math.min((currentPage - 1) * pageSize + 1, filteredData.length)}-
                    {Math.min(currentPage * pageSize, filteredData.length)}
                  </span>
                  {" "}of{" "}
                  <span className="font-semibold text-gray-900 dark:text-gray-100">{filteredData.length}</span>
                </span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className={cn(
                    "p-1.5 rounded-md transition-all",
                    currentPage === 1
                      ? "text-gray-300 dark:text-gray-700 cursor-not-allowed"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  )}
                  title="First page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={cn(
                    "p-1.5 rounded-md transition-all",
                    currentPage === 1
                      ? "text-gray-300 dark:text-gray-700 cursor-not-allowed"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  )}
                  title="Previous page"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Page
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={totalPages}
                    value={currentPage}
                    onChange={(e) => {
                      const page = parseInt(e.target.value);
                      if (page >= 1 && page <= totalPages) {
                        setCurrentPage(page);
                      }
                    }}
                    className="w-12 px-2 py-1 text-sm font-semibold text-center border rounded bg-white dark:bg-gray-950 border-gray-200 dark:border-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-400 focus:border-transparent"
                  />
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    of {totalPages}
                  </span>
                </div>

                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className={cn(
                    "p-1.5 rounded-md transition-all",
                    currentPage === totalPages
                      ? "text-gray-300 dark:text-gray-700 cursor-not-allowed"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  )}
                  title="Next page"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                <button
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className={cn(
                    "p-1.5 rounded-md transition-all",
                    currentPage === totalPages
                      ? "text-gray-300 dark:text-gray-700 cursor-not-allowed"
                      : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-gray-100"
                  )}
                  title="Last page"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
        </div>)
    }

      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px] bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-800">
          <DialogHeader>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
              <DialogTitle className="text-xl text-gray-900 dark:text-gray-100">Confirm Delete</DialogTitle>
            </div>
            <DialogDescription className="text-base pt-2 text-gray-600 dark:text-gray-400">
              Are you sure you want to delete this record? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          
          <div className="flex gap-3 justify-end mt-4">
            <Button
              variant="outline"
              onClick={() => {
                setDeleteDialogOpen(false);
                setItemToDelete(null);
              }}
              className="px-6 border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              className="px-6 bg-red-600 hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-700 text-white"
            >
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
