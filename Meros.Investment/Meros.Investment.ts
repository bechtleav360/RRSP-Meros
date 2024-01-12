//////////////////////////////////
//Auto-generated. Do NOT modify!//
//////////////////////////////////

import { MessageKey, QueryKey, Type, EnumType, registerSymbol } from '../../Framework/Signum/React/Reflection'
import * as Entities from '../../Framework/Signum/React/Signum.Entities'
import * as Operations from '../../Framework/Signum/React/Signum.Operations'
import * as Authorization from '../../Framework/Extensions/Signum.Authorization/Signum.Authorization'
import * as Project from '../Meros.Project/Meros.Project'
import * as Files from '../../Framework/Extensions/Signum.Files/Signum.Files'
import * as Word from '../../Framework/Extensions/Signum.Word/Signum.Word'
import * as Alerts from '../../Framework/Extensions/Signum.Alerts/Signum.Alerts'


export const InternalProjectModel = new Type<InternalProjectModel>("InternalProjectModel");
export interface InternalProjectModel extends Entities.ModelEntity {
  Type: "InternalProjectModel";
  role: string;
  orderReference: string;
  dLNTemplate: Entities.Lite<Word.WordTemplateEntity>;
  signatureEmailReceiver: Entities.Lite<Authorization.UserEntity>;
}

export module InvestmentAlert {
  export const InvestmentSent : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentSent");
  export const InvestmentApproved : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentApproved");
  export const InvestmentRejected : Alerts.AlertTypeSymbol = registerSymbol("AlertType", "InvestmentAlert.InvestmentRejected");
}

export module InvestmentAlertMessage {
  export const TargetHasBeenSentForApproval = new MessageKey("InvestmentAlertMessage", "TargetHasBeenSentForApproval");
  export const TargetApprovedBy0 = new MessageKey("InvestmentAlertMessage", "TargetApprovedBy0");
  export const TargetRejectedBy0 = new MessageKey("InvestmentAlertMessage", "TargetRejectedBy0");
}

export const InvestmentEntity = new Type<InvestmentEntity>("Investment");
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

export module InvestmentFileType {
  export const ReportFile : Files.FileTypeSymbol = registerSymbol("FileType", "InvestmentFileType.ReportFile");
  export const Attachment : Files.FileTypeSymbol = registerSymbol("FileType", "InvestmentFileType.Attachment");
}

export module InvestmentMessage {
  export const ProjectIsNotSelected = new MessageKey("InvestmentMessage", "ProjectIsNotSelected");
  export const InvestmentHasNotAssignedToAnyProject = new MessageKey("InvestmentMessage", "InvestmentHasNotAssignedToAnyProject");
  export const AlreadyAssigned = new MessageKey("InvestmentMessage", "AlreadyAssigned");
  export const Next = new MessageKey("InvestmentMessage", "Next");
  export const Year = new MessageKey("InvestmentMessage", "Year");
  export const PleaseWriteWhyYouAreRejctingTheInvestmentRequest = new MessageKey("InvestmentMessage", "PleaseWriteWhyYouAreRejctingTheInvestmentRequest");
  export const MoreThanOneProjectIsSelected = new MessageKey("InvestmentMessage", "MoreThanOneProjectIsSelected");
  export const SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1 = new MessageKey("InvestmentMessage", "SumOfTheOrderPositionsTotalMaxTime0HoursButInvestmentTotalHoursIs1");
  export const TheOrderPositionBookableDurationIsFrom0To1Contact2 = new MessageKey("InvestmentMessage", "TheOrderPositionBookableDurationIsFrom0To1Contact2");
  export const InvestmentIsNotApproved = new MessageKey("InvestmentMessage", "InvestmentIsNotApproved");
  export const Consumed = new MessageKey("InvestmentMessage", "Consumed");
  export const Used = new MessageKey("InvestmentMessage", "Used");
  export const InvestmentPlannedDurationDoesntMatchWithBookableFrom = new MessageKey("InvestmentMessage", "InvestmentPlannedDurationDoesntMatchWithBookableFrom");
  export const InvestmentPlannedDurationDoesntMatchWithBookableTo = new MessageKey("InvestmentMessage", "InvestmentPlannedDurationDoesntMatchWithBookableTo");
  export const InvestmentApproverIsNotConfigured = new MessageKey("InvestmentMessage", "InvestmentApproverIsNotConfigured");
  export const PlannedStartDateAndPlannedEndDateShouldBeInSameYear = new MessageKey("InvestmentMessage", "PlannedStartDateAndPlannedEndDateShouldBeInSameYear");
  export const BookableFromDoesntMatchWithInvestmentPlannedDuration = new MessageKey("InvestmentMessage", "BookableFromDoesntMatchWithInvestmentPlannedDuration");
  export const BookableToDoesntMatchWithInvestmentPlannedDuration = new MessageKey("InvestmentMessage", "BookableToDoesntMatchWithInvestmentPlannedDuration");
  export const InvestId = new MessageKey("InvestmentMessage", "InvestId");
  export const ProjectManagerIsNotDefined = new MessageKey("InvestmentMessage", "ProjectManagerIsNotDefined");
  export const InternalProjectCustomerIsNotDefinedInConfiguration = new MessageKey("InvestmentMessage", "InternalProjectCustomerIsNotDefinedInConfiguration");
  export const PricePerHourIsNotDefinedInConfiguration = new MessageKey("InvestmentMessage", "PricePerHourIsNotDefinedInConfiguration");
  export const TotalDays = new MessageKey("InvestmentMessage", "TotalDays");
  export const HRSupervisorIsNotConfigured = new MessageKey("InvestmentMessage", "HRSupervisorIsNotConfigured");
  export const InvestmentTemplateIsNotCreated = new MessageKey("InvestmentMessage", "InvestmentTemplateIsNotCreated");
}

export module InvestmentOperation {
  export const Create : Operations.ConstructSymbol_Simple<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Create");
  export const Clone : Operations.ConstructSymbol_From<InvestmentEntity, InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Clone");
  export const Save : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Save");
  export const Generate : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Generate");
  export const RequestToApprove : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.RequestToApprove");
  export const Approve : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Approve");
  export const Reject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Reject");
  export const Archive : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Archive");
  export const AssignToProject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.AssignToProject");
  export const CreateNewProject : Operations.ExecuteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.CreateNewProject");
  export const Delete : Operations.DeleteSymbol<InvestmentEntity> = registerSymbol("Operation", "InvestmentOperation.Delete");
}

export const InvestmentState = new EnumType<InvestmentState>("InvestmentState");
export type InvestmentState =
  "Draft" |
  "Generated" |
  "Requested" |
  "Approved" |
  "Rejected" |
  "Archived";

export const OrderPositionInvestmentMixin = new Type<OrderPositionInvestmentMixin>("OrderPositionInvestmentMixin");
export interface OrderPositionInvestmentMixin extends Entities.MixinEntity {
  Type: "OrderPositionInvestmentMixin";
  investment: Entities.Lite<InvestmentEntity> | null;
}

