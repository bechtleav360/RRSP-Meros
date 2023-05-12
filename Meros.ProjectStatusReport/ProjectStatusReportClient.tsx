import * as React from 'react'
import { RouteObject } from 'react-router'
import { EntitySettings } from '@framework/Navigator'
import * as Navigator from '@framework/Navigator'
import * as Finder from '@framework/Finder'
import * as Constructor from '@framework/Constructor'
import { EntityOperationSettings } from '@framework/Operations'
import * as Operations from '@framework/Operations'
import * as AppContext from "@framework/AppContext"

import { Lite, JavascriptMessage, getToString, EntityPack, getMixin, CorruptMixin } from '@framework/Signum.Entities'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import * as AuthClient from '@extensions/Signum.Authorization/AuthClient'

import { EntityLink, FilterOption, SearchValue } from '@framework/Search';
import { CompanyEntity, ExternalProjectMemberEntity, IProjectMember, MissingMembersModel, ProjectEntity, ProjectMemberEntity, ProjectMessage, ProjectPositionEntity, ProjectState } from '../Working/Agile360.Working';
import {
  ConsumedCostStatisticsEmbedded, ConsumedTimeStatisticsEmbedded, ProjectOverallProgressEmbedded, ProjectProgressStatusEmbedded,
  ProjectStatusReportEntity, ProjectStatusReportOperation, ProjectStatusReportTemplateEntity, MeetingProtocolEntity,
  MeetingProtocolOperation, ProtocolPointEntity, ProtocolPointOperation, ProtocolTypeEntity, ISOReportEntity,
  ISOReportOperation, ISODocumentEmbedded, ISOReportMessage, ProtocolMessage, StakeholderEntity, StakeholderLogEntity,
  ProtocolEmailRecipientsModel, CommunicationLetterEntity, CommunicationLetterOperation, StakeholderEmailRecipientsModel, RiskLibraryEntity, ProjectRiskEntity, ProjectRiskMeasureEmbedded, RiskCategoryTableEntity, ProjectRiskOperation, PlanningGroupEntity, ResourcePlanRequest, DayPlanEntity, DocumentQMEntity, DocumentQMCriteriaEntity, DocumentQMCommentEntity, DocumentQMOperation, ISODocumentSettingEntity, MilestoneEntity, ProtocolExcelImportModel, SkillGroupEntity, SkillSubGroupEntity, UserSkillEntity, RoadmapEntity, RoadmapTopicEntity, EventEntity, RoadmapMessage,
} from './Agile360.ProMT';
import { classes, softCast } from '@framework/Globals';
import SelectorModal from '@framework/SelectorModal';
import ProtocolPointFilter from './Templates/ProtocolPointFilter';
import { FindOptionsAutocompleteConfig, TypeContext } from '@framework/Lines';
import { ColorCircle, ConsumedCostCell, ConsumedTimeCell, KeyIndicatorCell, OverallProgressCell } from './Templates/ProjectStatusReport';
import { CustomerEntity } from '../Billing/Agile360.Billing';
import { IsoDlocumentCell } from './Templates/IsoReport';
import { toAbsoluteUrl } from '@framework/AppContext';
import { HtmlViewer } from '../Working/Templates/TaskHtmlEditor'
import { OverlayTrigger } from 'react-bootstrap'
import { Popover } from 'react-bootstrap'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { onWidgets } from '@framework/Frames/Widgets'
import { getOtherProject } from '../Working/WorkingClient'
import { ajaxGet, ajaxGetRaw, ajaxPost, ajaxPostRaw, saveFile } from '@framework/Services'
import MessageModal from '@framework/Modals/MessageModal'
import { ImportComponent } from '@framework/ImportComponent'
import { WordTemplateEntity } from '@extensions/Signum.Word/Signum.Word'
import { TypeaheadOptions } from '@framework/Components/Typeahead'
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig'
import { getAccessToken, getMsalAccount } from '@extensions/Signum.Authorization.ActiveDirectory/AzureAD/AzureAD'
import { decryptData, LockedContent, useCryptoKey } from './Cryptography'
import { useAPI } from '@framework/Hooks'

export function start(options: { routes: RouteObject[] }) {
  Navigator.getSettings(UserQueryEntity)!.overrideView((rep) => {
    rep.insertAfterLine(u => u.includeDefaultFilters, ctx => [
      <ValueLine ctx={ctx.subCtx(UserQueryMixin).subCtx(uqm => uqm.specialUserQuery)}
        readOnly={ctx.readOnly || !AuthClient.isPermissionAuthorized(SpecialUserQueryPermission.ChangeSpecialUserQuery)} />,
    ]);
  });
}

