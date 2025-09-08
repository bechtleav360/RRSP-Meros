//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Basics from '../../Framework/Signum/React/Signum.Basics'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../Meros.Project/Meros.Project'
import * as Orders from '../Meros.Project/Orders/Meros.Project.Orders'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const DomainRoleInvestmentMixin: Type<DomainRoleInvestmentMixin> = new Type<DomainRoleInvestmentMixin>("DomainRoleInvestmentMixin");
export interface DomainRoleInvestmentMixin extends Entities.MixinEntity {
  Type: "DomainRoleInvestmentMixin";
  investment: Project.AccessLevel;
}

export const InternalProjectModel: Type<InternalProjectModel> = new Type<InternalProjectModel>("InternalProjectModel");
export interface InternalProjectModel extends Entities.ModelEntity {
  Type: "InternalProjectModel";
  role: string;
  orderReference: string;
  dLNTemplate: Entities.Lite<Word.WordTemplateEntity>;
  signatureEmailReceiver: Entities.Lite<Authorization.UserEntity>;
}

export namespace InvestmentAlert {
  export const InvestmentSent : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentSent");
  export const InvestmentApproved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentApproved");
  export const InvestmentRejected : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentRejected");
}

export namespace InvestmentAlertMessage {
  export const TargetHasBeenSentForApproval: MessageKey = new MessageKey("InvestmentAlertMessage", "TargetHasBeenSentForApproval");
  export const TargetApprovedBy0: MessageKey = new MessageKey("InvestmentAlertMessage", "TargetApprovedBy0");
  export const TargetRejectedBy0: MessageKey = new MessageKey("InvestmentAlertMessage", "TargetRejectedBy0");
}

export const InvestmentEntity: Type<InvestmentEntity> = new Type<InvestmentEntity>("Investment");
export interface InvestmentEntity extends Entities.Entity {
  Type: "Investment";
  requester: Entities.Lite<Authorization.UserEntity>;
  requestDate: string /*DateOnly*/;
  plannedStartDate: string /*DateOnly*/;
  plannedEndDate: string /*DateOnly*/;
  title: string;
  projectName: string | null;
  projectManager: Entities.Lite<Authorization.UserEntity> | null;
  description: string;
  state: InvestmentState;
  members: Entities.MList<Entities.Lite<Authorization.UserEntity>>;
  totalHours: number;
  previous: Entities.Lite<InvestmentEntity> | null;
  project: Entities.Lite<Project.ProjectEntity> | null;
  orderProject: Entities.Lite<Orders.OrderProjectEntity> | null;
  rejectComment: string | null;
  approver: Entities.Lite<Authorization.UserEntity> | null;
  initialSituation: string | null;
  targetSituation: string | null;
  addedValue: string | null;
  affectedComponentsAndOrProcesses: string | null;
  solutionVariants: string | null;
  solution: string | null;
  risk: string | null;
  attachments: Entities.MList<Files.FilePathEmbedded>;
  generatedFile: Files.FilePathEmbedded | null;
}

export namespace InvestmentFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "InvestmentFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "InvestmentFileType.Attachment");
}

export namespace InvestmentMessage {
  export const ProjectIsNotSelected: MessageKey = new MessageKey("InvestmentMessage", "ProjectIsNotSelected");
  export const InvestmentHasNotAssignedToAnyProject: MessageKey = new MessageKey("InvestmentMessage", "InvestmentHasNotAssignedToAnyProject");
  export const AlreadyAssigned: MessageKey = new MessageKey("InvestmentMessage", "AlreadyAssigned");
  export const Next: MessageKey = new MessageKey("InvestmentMessage", "Next");
  export const Year: MessageKey = new MessageKey("InvestmentMessage", "Year");
  export const PleaseWriteWhyYouAreRejctingTheInvestmentRequest: MessageKey = new MessageKey("InvestmentMessage", "PleaseWriteWhyYouAreRejctingTheInvestmentRequest");
  export const MoreThanOneProjectIsSelected: MessageKey = new MessageKey("InvestmentMessage", "MoreThanOneProjectIsSelected");
  export const SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1: MessageKey = new MessageKey("InvestmentMessage", "SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1");
  export const TheOrderPositionBookableDurationIsFrom0To1Contact2: MessageKey = new MessageKey("InvestmentMessage", "TheOrderPositionBookableDurationIsFrom0To1Contact2");
  export const InvestmentIsNotApproved: MessageKey = new MessageKey("InvestmentMessage", "InvestmentIsNotApproved");
  export const Consumed: MessageKey = new MessageKey("InvestmentMessage", "Consumed");
  export const Used: MessageKey = new MessageKey("InvestmentMessage", "Used");
  export const InvestmentPlannedDurationDoesntMatchWithBookableFrom: MessageKey = new MessageKey("InvestmentMessage", "InvestmentPlannedDurationDoesntMatchWithBookableFrom");
  export const InvestmentPlannedDurationDoesntMatchWithBookableTo: MessageKey = new MessageKey("InvestmentMessage", "InvestmentPlannedDurationDoesntMatchWithBookableTo");
  export const InvestmentApproverIsNotConfigured: MessageKey = new MessageKey("InvestmentMessage", "InvestmentApproverIsNotConfigured");
  export const PlannedStartDateAndPlannedEndDateShouldBeInSameYear: MessageKey = new MessageKey("InvestmentMessage", "PlannedStartDateAndPlannedEndDateShouldBeInSameYear");
  export const BookableFromDoesntMatchWithInvestmentPlannedDuration: MessageKey = new MessageKey("InvestmentMessage", "BookableFromDoesntMatchWithInvestmentPlannedDuration");
  export const BookableToDoesntMatchWithInvestmentPlannedDuration: MessageKey = new MessageKey("InvestmentMessage", "BookableToDoesntMatchWithInvestmentPlannedDuration");
  export const InvestId: MessageKey = new MessageKey("InvestmentMessage", "InvestId");
  export const ProjectManagerIsNotDefined: MessageKey = new MessageKey("InvestmentMessage", "ProjectManagerIsNotDefined");
  export const InternalProjectCustomerIsNotDefinedInConfiguration: MessageKey = new MessageKey("InvestmentMessage", "InternalProjectCustomerIsNotDefinedInConfiguration");
  export const PricePerHourIsNotDefinedInConfiguration: MessageKey = new MessageKey("InvestmentMessage", "PricePerHourIsNotDefinedInConfiguration");
  export const TotalDays: MessageKey = new MessageKey("InvestmentMessage", "TotalDays");
  export const HRSupervisorIsNotConfigured: MessageKey = new MessageKey("InvestmentMessage", "HRSupervisorIsNotConfigured");
  export const InvestmentTemplateIsNotCreated: MessageKey = new MessageKey("InvestmentMessage", "InvestmentTemplateIsNotCreated");
  export const InvestmentModuleIsOnlyEditableInProjectDomain: MessageKey = new MessageKey("InvestmentMessage", "InvestmentModuleIsOnlyEditableInProjectDomain");
}

export namespace InvestmentOperation {
  export const Create : Operations.ConstructSymbol_Simple<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Create");
  export const Clone : Operations.ConstructSymbol_From<InvestmentEntity, InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Clone");
  export const Save : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Generate");
  export const RequestToApprove : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.RequestToApprove");
  export const Approve : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Approve");
  export const Reject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Reject");
  export const Archive : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Archive");
  export const AssignToProject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.AssignToProject");
  export const CreateNewProjectAndOrderProject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.CreateNewProjectAndOrderProject");
  export const CreateNewOrderProject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.CreateNewOrderProject");
  export const Delete : Operations.DeleteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Delete");
}

export namespace InvestmentPermission {
  export const CreateOrderPositionMoreThanInvestment : Basics.PermissionSymbol = registerSymbol("Permission", "InvestmentPermission.CreateOrderPositionMoreThanInvestment");
}

export const InvestmentState: EnumType<InvestmentState> = new EnumType<InvestmentState>("InvestmentState");
export type InvestmentState =
  "Draft" |
  "Generated" |
  "Requested" |
  "Approved" |
  "Rejected" |
  "Archived";

export const OrderPositionInvestmentMixin: Type<OrderPositionInvestmentMixin> = new Type<OrderPositionInvestmentMixin>("OrderPositionInvestmentMixin");
export interface OrderPositionInvestmentMixin extends Entities.MixinEntity {
  Type: "OrderPositionInvestmentMixin";
  investment: Entities.Lite<InvestmentEntity> | null;
}

