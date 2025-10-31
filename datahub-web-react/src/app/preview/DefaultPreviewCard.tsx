import { Button, Divider, Tooltip, Typography } from 'antd';
import React, { ReactNode, useState } from 'react';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';

import { PreviewType } from '@app/entity/Entity';
import { useEntityData } from '@app/entity/shared/EntityContext';
import ExternalUrlButton from '@app/entity/shared/ExternalUrlButton';
import { usePreviewData } from '@app/entity/shared/PreviewContext';
import { DeprecationPill } from '@app/entity/shared/components/styled/DeprecationPill';
import { ExpandedActorGroup } from '@app/entity/shared/components/styled/ExpandedActorGroup';
import NoMarkdownViewer from '@app/entity/shared/components/styled/StripMarkdownText';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import EntityCount from '@app/entity/shared/containers/profile/header/EntityCount';
import { EntityHealth } from '@app/entity/shared/containers/profile/header/EntityHealth';
import PlatformContentView from '@app/entity/shared/containers/profile/header/PlatformContent/PlatformContentView';
import StructuredPropertyBadge from '@app/entity/shared/containers/profile/header/StructuredPropertyBadge';
import { getNumberWithOrdinal } from '@app/entity/shared/utils';
import EntityPaths from '@app/preview/EntityPaths/EntityPaths';
import { getUniqueOwners } from '@app/preview/utils';
import SearchTextHighlighter from '@app/search/matches/SearchTextHighlighter';
import { DataProductLink } from '@app/shared/tags/DataProductLink';
import TagTermGroup from '@app/shared/tags/TagTermGroup';
import useContentTruncation from '@app/shared/useContentTruncation';
import DataProcessInstanceInfo from '@src/app/preview/DataProcessInstanceInfo';

import {
    Container,
    CorpUser,
    DataProcessRunEvent,
    DataProduct,
    Dataset,
    Deprecation,
    Domain,
    Entity,
    DfSubscription,
    MemberInfo,
    EntityPath,
    GlobalTags,
    GlossaryTerms,
    Health,
    Maybe,
    Owner,
    ParentContainersResult,
    SearchInsight,
} from '@types';

const PreviewContainer = styled.div`
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
    padding: 8px 10px;
`;

const LeftColumn = styled.div<{ expandWidth: boolean }>`
    max-width: ${(props) => (props.expandWidth ? '100%' : '60%')};
`;

const RightColumn = styled.div`
    max-width: 10%;
    display: flex;
    justify-content: flex-end;
`;

const TitleContainer = styled.div`
    margin-bottom: 5px;
    line-height: 30px;

    .entityCount {
        margin-bottom: 2px;
    }
`;

const EntityTitleContainer = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
`;

const DeletedButton = styled.div`
    display: flex;
    position: relative;
    bottom: 6px;
    height: 24px;
    margin-left: -3px;
    padding: 0px 5px;
    justify-content: center;
    align-items: center;
    gap: 4px;
    width: 100px;
    font-color: #d63d43;
    border-radius: 100px;
    border: 1px solid var(--hcpui-library-red-red-400, #D63D43);
    background: var(--hcpui-library-neutrals-white, #FFF);  
`

const EntityTitle = styled(Typography.Text)<{ $titleSizePx?: number
    $color?: string}>`
    display: block;
    ${(props) => props.$color === undefined && `
    &&&:hover {
        text-decoration: underline;
    }
    `}

    &&& {
        font-size: ${(props) => props.$titleSizePx || 16}px;
        vertical-align: middle;
        color: #0066F5;
        height: 32px;
        font-style: normal;  
        font-weight: 700;
        font-size: 18px;
        line-height: 32px;
        font-family: Arial;
    }
    overflow: hidden;
    text-overflow: ellipsis; 
`;

const CardEntityTitle = styled(EntityTitle)`
    max-width: 350px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 700;
    color: ${ANTD_GRAY[7]};
`;

const PlatformDivider = styled.div`
    display: inline-block;
    padding-left: 10px;
    margin-right: 10px;
    border-right: 1px solid ${ANTD_GRAY[4]};
    height: 21px;
    vertical-align: text-top;
`;

const DescriptionContainer = styled.div`
    margin-top: 5px;
    color: #556573;
    font-family: "Enterprise Sans VF";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 16px;
    padding-bottom: 12px;
    span ~ span {
        padding-left: 10px;
    }
`;

const UniqueIdContainer = styled.div`
    color: #556573;
    font-family: "Enterprise Sans VF";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 16px;
`;

const TagContainer = styled.div`
    display: inline-flex;
    margin-left: 0px;
    margin-top: 3px;
    flex-wrap: wrap;
    margin-right: 8px;
`;

const TagSeparator = styled.div`
    margin: 2px 8px 0 0;
    height: 17px;
    border-right: 1px solid #cccccc;
`;

const InsightContainer = styled.div`
    margin-top: 12px;
`;

const InsightsText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 600;
    color: ${ANTD_GRAY[7]};
`;

const InsightIconContainer = styled.span`
    margin-right: 4px;
`;

const UserListContainer = styled.div`
    display: flex;
    flex-direction: column;
    justify-content: right;
    margin-right: 8px;
`;

const UserListDivider = styled(Divider)`
    padding: 4px;
    height: auto;
`;

const UserListTitle = styled(Typography.Text)`
    text-align: right;
    margin-bottom: 10px;
    padding-right: 12px;
`;

const TechicalNameContainer = styled.div`
    display: block;
    padding-top: 0px;
    margin-bottom: 10px;
    color: #1b2f41;
    font-family: Arial;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 18px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const UniqueIdSpan = styled.span`
    font-family: "Enterprise Sans VF";
    line-height: 20px;
`;

interface Props {
    name: string;
    urn: string;
    isRemoved?: boolean;
    uniqueId?: string;
    logoUrl?: string;
    logoComponent?: JSX.Element;
    url: string;
    description?: string;
    subscriptionData?: DfSubscriptionBundle | null;
    type?: string;
    typeIcon?: JSX.Element;
    platform?: string;
    platformInstanceId?: string;
    platforms?: Maybe<string | undefined>[];
    logoUrls?: Maybe<string | undefined>[];
    qualifier?: string | null;
    tags?: GlobalTags;
    owners?: Array<Owner> | null;
    adminUsers?: Array<Maybe<MemberInfo>> | null
    deprecation?: Deprecation | null;
    topUsers?: Array<CorpUser> | null;
    externalUrl?: string | null;
    entityTitleSuffix?: React.ReactNode;
    subHeader?: React.ReactNode;
    snippet?: React.ReactNode;
    insights?: Array<SearchInsight> | null;
    glossaryTerms?: GlossaryTerms;
    namespace?: Array<string>;
    container?: Container;
    domain?: Domain | undefined | null;
    domains?: Domain[] | undefined | null;
    dataProduct?: DataProduct | undefined | null;
    entityCount?: number;
    displayAssetCount?: boolean;
    dataTestID?: string;
    titleSizePx?: number;
    onClick?: () => void;
    // this is provided by the impact analysis view. it is used to display
    // how the listed node is connected to the source node
    degree?: number;
    parentContainers?: ParentContainersResult | null;
    parentEntities?: Entity[] | null;
    previewType?: Maybe<PreviewType>;
    paths?: EntityPath[];
    technicalName?: string;
    newWindow?: boolean;
    health?: Health[];
    cardinality?: string | null;
    parentDataset?: Dataset;
    lastRunEvent?: DataProcessRunEvent | null;
}

export default function DefaultPreviewCard({
    name,
    urn,
    isRemoved,
    uniqueId,
    logoUrl,
    logoComponent,
    url,
    description,
    subscriptionData,
    type,
    typeIcon,
    platform,
    platformInstanceId,
    // TODO(Gabe): support qualifier in the new preview card
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    qualifier,
    tags,
    owners,
    adminUsers,
    topUsers,
    subHeader,
    snippet,
    insights,
    glossaryTerms,
    namespace,
    domain,
    domains,
    dataProduct,
    container,
    deprecation,
    entityCount,
    displayAssetCount,
    titleSizePx,
    dataTestID,
    externalUrl,
    entityTitleSuffix,
    onClick,
    degree,
    parentContainers,
    parentEntities,
    platforms,
    logoUrls,
    previewType,
    paths,
    technicalName,
    newWindow,
    health,
    cardinality,
    parentDataset,
    lastRunEvent,
}: Props) {
    let isTopUsers = false;
    let isOwners = false;

    // sometimes these lists will be rendered inside an entity container (for example, in the case of impact analysis)
    // in those cases, we may want to enrich the preview w/ context about the container entity
    const { entityData } = useEntityData();
    const previewData = usePreviewData();
    const insightViews: Array<ReactNode> = [
        ...(insights?.map((insight) => (
            <>
                <InsightIconContainer>{insight.icon}</InsightIconContainer>
                <InsightsText>{insight.text}</InsightsText>
            </>
        )) || []),
    ];
    const hasGlossaryTerms = !!glossaryTerms?.terms?.length;
    const hasTags = !!tags?.tags?.length;
    if (snippet) {
        insightViews.push(snippet);
    }
    const [descriptionExpanded, setDescriptionExpanded] = useState(false);

    const { contentRef, isContentTruncated } = useContentTruncation(container);

    const onPreventMouseDown = (event) => {
        event.preventDefault();
        event.stopPropagation();
    };

    const shouldShowRightColumn =
        (topUsers && topUsers.length > 0) ||
        (owners && owners.length > 0) ||
        (adminUsers && adminUsers.length > 0) ||
        lastRunEvent?.timestampMillis ||
        lastRunEvent?.durationMillis ||
        lastRunEvent?.result?.resultType;
    const uniqueOwners = getUniqueOwners(owners);

    const PADUTerm =
    glossaryTerms?.terms?.find(
        (term) =>
            term.term?.urn.includes('urn:li:glossaryTerm:padurating') && !term.term?.urn?.toLowerCase()?.includes('pending'),
    )?.term?.properties?.name || '';

    
    if (topUsers && topUsers.length > 0) { // if there are top users, show the top users hover
        isTopUsers = true; 
    }
    if (owners && owners.length > 0) { // if there are owners, show the owners hover
        isOwners = true;
    }

    return (
        <PreviewContainer data-testid={dataTestID} onMouseDown={onPreventMouseDown}>
            <LeftColumn key="left-column" expandWidth={!shouldShowRightColumn}>
                <TitleContainer>
                    {isRemoved && (
                        <DeletedButton>
                            <Button type="text" style={{
                                fontSize: '12px',
                                fontStyle: 'normal',
                                fontWeight: 400,
                                color: 'var(--hcpui-library-red-red-400, #D63D43)'
                            }}>
                                <Tooltip title="Dataset was deleted from the source platform">
                                    Source deleted
                                </Tooltip>
                            </Button>
                        </DeletedButton>
                    )}
                    <PlatformContentView
                        platformName={platform}
                        platformLogoUrl={logoUrl}
                        platformNames={platforms}
                        platformLogoUrls={logoUrls}
                        entityLogoComponent={logoComponent}
                        instanceId={platformInstanceId}
                        typeIcon={typeIcon}
                        entityType={type}
                        subscriptionData={subscriptionData}
                        dataProductData={dataProduct}
                        parentContainers={parentContainers?.containers}
                        parentEntities={parentEntities}
                        parentContainersRef={contentRef}
                        namespace={namespace}
                        areContainersTruncated={isContentTruncated}
                        PADUTerm={PADUTerm}
                        parentDataset={parentDataset}
                    />
                    <EntityTitleContainer>
                        {url != '' ? (
                            <Link
                            to={url}
                            style={{
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                            }}
                            target={(newWindow && '_blank') || ''}
                        >
                            {previewType === PreviewType.HOVER_CARD ? (
                                <CardEntityTitle onClick={onClick} $titleSizePx={titleSizePx}>
                                    {name || ' '}
                                </CardEntityTitle>
                            ) : (
                                <EntityTitle onClick={onClick} $titleSizePx={titleSizePx}>
                                    <SearchTextHighlighter field="name" text={name || ''} />
                                </EntityTitle>
                            )}
                            </Link>
                        ):(
                            <EntityTitle $titleSizePx={titleSizePx} $color='808080'>
                                    {name || ' '}
                            </EntityTitle>
                        )}
                        {deprecation?.deprecated && (
                            <DeprecationPill deprecation={deprecation} urn="" showUndeprecate={false} />
                        )}
                        {health && health.length > 0 ? <EntityHealth baseUrl={url} health={health} /> : null}
                        <StructuredPropertyBadge structuredProperties={previewData?.structuredProperties} />
                        {externalUrl && (
                            <ExternalUrlButton
                                externalUrl={externalUrl}
                                platformName={platform}
                                entityUrn={urn}
                                entityType={type}
                            />
                        )}
                        {entityTitleSuffix}
                    </EntityTitleContainer>
                    {degree !== undefined && degree !== null && (
                        <Tooltip
                            title={`This entity is a ${getNumberWithOrdinal(degree)} degree connection to ${
                                entityData?.name || 'the source entity'
                            }`}
                        >
                            <PlatformText>{getNumberWithOrdinal(degree)}</PlatformText>
                        </Tooltip>
                    )}
                    {!!degree && entityCount && <PlatformDivider />}
                    <EntityCount entityCount={entityCount} displayAssetsText={displayAssetCount} />
                </TitleContainer>
                {paths && paths.length > 0 && <EntityPaths paths={paths} resultEntityUrn={urn || ''} />}
                {technicalName && technicalName?.length > 0 && (
                    <TechicalNameContainer>{technicalName}</TechicalNameContainer>
                )}
                {uniqueId && uniqueId.length > 0 && (
                    <UniqueIdContainer>
                        <Typography.Text>
                            <UniqueIdSpan>{uniqueId}</UniqueIdSpan>
                        </Typography.Text>
                    </UniqueIdContainer>
                )}
                {description && description.length > 0 && (
                    <DescriptionContainer>
                        <NoMarkdownViewer
                            limit={350}
                            shouldWrap={previewType === PreviewType.HOVER_CARD}
                            readMore={
                                previewType === PreviewType.HOVER_CARD ? (
                                    <Typography.Link
                                        onClickCapture={(e) => {
                                            onPreventMouseDown(e);
                                            setDescriptionExpanded(!descriptionExpanded);
                                        }}
                                    >
                                        {descriptionExpanded ? 'Show Less' : 'Show More'}
                                    </Typography.Link>
                                ) : undefined
                            }
                            customRender={(text) => <SearchTextHighlighter field="description" text={text} />}
                        >
                            {description}
                        </NoMarkdownViewer>
                    </DescriptionContainer>
                )}
                {subscriptionData && (
                    <DescriptionContainer>
                        <span>
                            <b>Data Product: </b>
                            {[
                                ...new Set(
                                    subscriptionData?.info?.associatedSubscriptions
                                        ?.map(sub => sub.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name || '')
                                        .filter(name => name)
                                )
                            ].join(', ') || ''}
                        </span>
                        <span><b>Resource Group: </b>{subscriptionData?.commonProperties?.hcdpIdentity?.info?.resourceGroupAlias || ''}</span>
                        <span><b>Access Group: </b>{subscriptionData?.commonProperties?.hcdpIdentity?.info?.dataAccessGroupName || ''}</span>
                    </DescriptionContainer>
                )}
                {cardinality && (
                    <DescriptionContainer>
                        <span><b>Cardinality: </b>{cardinality}</span>
                    </DescriptionContainer>
                )}
                {(dataProduct || domain || domains || hasGlossaryTerms || hasTags) && (
                    <TagContainer>
                        {/* if there's a domain and dataProduct, show dataProduct */}
                        {dataProduct && <DataProductLink dataProduct={dataProduct} />}
                        {!dataProduct && domain && <TagTermGroup domain={domain} maxShow={3} />}
                        {!dataProduct && domains && <TagTermGroup domains={domains} maxShow={3} />}
                        {(dataProduct || domain || domains) && hasGlossaryTerms && <TagSeparator />}
                        {hasGlossaryTerms && <TagTermGroup uneditableGlossaryTerms={glossaryTerms} maxShow={3} />}
                        {((hasGlossaryTerms && hasTags) || ((dataProduct || domain) && hasTags)) && <TagSeparator />}
                        {hasTags && <TagTermGroup uneditableTags={tags} maxShow={3} />}
                    </TagContainer>
                )}
                {subHeader}
                {insightViews.length > 0 && (
                    <InsightContainer>
                        {insightViews.map((insightView, index) => (
                            <span>
                                {insightView}
                                {index < insightViews.length - 1 && <PlatformDivider />}
                            </span>
                        ))}
                    </InsightContainer>
                )}
            </LeftColumn>
            {shouldShowRightColumn && (
                <RightColumn key="right-column">
                    <DataProcessInstanceInfo timestampMillis={lastRunEvent?.timestampMillis || 0} {...lastRunEvent} />
                    {topUsers && topUsers?.length > 0 && (
                        <>
                            <UserListContainer>
                                <UserListTitle strong>Top Users</UserListTitle>
                                <div>
                                    <ExpandedActorGroup actors={topUsers} max={2} isTopUsers={isTopUsers} urn={urn} />
                                </div>
                            </UserListContainer>
                        </>
                    )}
                    {(topUsers?.length || 0) > 0 && (uniqueOwners?.length || 0) > 0 && (
                        <UserListDivider type="vertical" />
                    )}
                    {uniqueOwners && uniqueOwners?.length > 0 && (
                        <>
                            <UserListContainer>
                                <UserListTitle strong>Owners</UserListTitle>
                                <div>
                                    <ExpandedActorGroup actors={uniqueOwners.map((owner) => owner.owner)} max={2} isOwners={isOwners} />
                                </div>
                            </UserListContainer>
                        </>
                    )}
                    {adminUsers && adminUsers?.length > 0 && (
                        <UserListContainer>
                            <UserListTitle strong>Admins</UserListTitle>
                            <div>
                                <ExpandedActorGroup actors={adminUsers.map((admin) => admin?.user).filter(Boolean) as CorpUser[]} max={2} />
                            </div>
                        </UserListContainer>
                    )}
                </RightColumn>
            )}
        </PreviewContainer>
    );
}
