import React, { ReactNode, useContext, useEffect, useState } from 'react';
import { Button, Divider, Row, Table, Tooltip, Typography } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';

import { ArrowRightOutlined } from '@ant-design/icons';
import { ColumnsType } from 'antd/lib/table';
import Highlight from 'react-highlighter';
import {
    GlobalTags,
    Owner,
    GlossaryTerms,
    SearchInsight,
    Container,
    ParentContainersResult,
    Maybe,
    CorpUser,
    Deprecation,
    Domain,
    EntityPath,
    DataProduct,
    Health,
    Entity,
    FineGrainedLineage,
    LineageDirection,
} from '../../../../types.generated';
import { ANTD_GRAY } from "../../shared/constants";
import { getNumberWithOrdinal } from "../../shared/utils";
import { useEntityData } from "../../shared/EntityContext";
import PlatformContentView from "../../shared/containers/profile/header/PlatformContent/PlatformContentView";
import useContentTruncation from '../../../shared/useContentTruncation';
import { ExpandedActorGroup } from "../../shared/components/styled/ExpandedActorGroup";
import { DeprecationPill } from "../../shared/components/styled/DeprecationPill";
import { PreviewType } from "../../Entity";
import ExternalUrlButton from "../../shared/ExternalUrlButton";
import { EntityHealth } from "../../shared/containers/profile/header/EntityHealth";
import SearchTextHighlighter from '../../../search/matches/SearchTextHighlighter';
import { getUniqueOwners } from '../../../preview/utils';
import { LineageTabContext } from '@app/entityV2/shared/tabs/Lineage/LineageTabContext';
import { StyledTable } from '../../shared/components/styled/StyledTable';
import StripMarkdownText, { removeMarkdown } from '../../shared/components/styled/StripMarkdownText';
import { Editor } from '../../shared/tabs/Documentation/components/editor/Editor';

const PreviewContainer = styled.div`
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
    font-family: 'Enterprise Sans VF';
`;

const TitleContainer = styled.div`
    margin-bottom: 5px;
    line-height: 30px;
    .entityCount {
        margin-bottom: 2px;
    }
    font-family: 'Enterprise Sans VF';
`;

const EntityTitleContainer = styled.div`
    display: flex;
    align-items: center;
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
    color: #d63d43;
    border-radius: 100px;
    border: 1px solid var(--hcpui-library-red-red-400, #d63d43);
    background: var(--hcpui-library-neutrals-white, #fff);
`;

const EntityTitle = styled(Typography.Text)<{ $titleSizePx?: number; $color?: string }>`
    display: block;
    ${(props) =>
        props.$color === undefined &&
        `
    &&&:hover {
        text-decoration: underline;
    }
    `}

    &&& {
        margin-right: 8px;
        font-size: ${(props) => props.$titleSizePx || 16}px;
        vertical-align: middle;
        color: #0066f5;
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

interface LineageDataType {
    field1Name: string;
    field2Name: string;
    field3Name?: string;
}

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

const ExpandedActions = styled.div`
    height: 10px;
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

const ReadLessText = styled(Typography.Link)`
    margin-right: 4px;
`;

const StyledViewer = styled(Editor)`
    padding-right: 8px;
    display: block;

    .remirror-editor.ProseMirror {
        padding: 0;
    }
`;

const TextContainer = styled.div`
    display: block;
    overflow-wrap: break-word;
    white-space: wrap;
    width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const highlightMatchStyle = { background: '#FFEC3D', padding: '0' };

interface Props {
    name: string;
    urn: string;
    isRemoved?: boolean;
    uniqueId?: string;
    logoUrl?: string;
    logoComponent?: JSX.Element;
    url: string;
    description?: string;
    type?: string;
    typeIcon?: JSX.Element;
    platform?: string;
    platformInstanceId?: string;
    platforms?: Maybe<string | undefined>[];
    logoUrls?: Maybe<string | undefined>[];
    qualifier?: string | null;
    tags?: GlobalTags;
    owners?: Array<Owner> | null;
    deprecation?: Deprecation | null;
    topUsers?: Array<CorpUser> | null;
    externalUrl?: string | null;
    entityTitleSuffix?: React.ReactNode;
    subHeader?: React.ReactNode;
    snippet?: React.ReactNode;
    insights?: Array<SearchInsight> | null;
    glossaryTerms?: GlossaryTerms;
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
    fineGrainedLineages?: Maybe<FineGrainedLineage[]> | undefined;
    fieldFilter?: string;
    upstreamLineages?: FineGrainedLineage[] | undefined;
}
type ColumnTypes = ColumnsType<LineageDataType>;
const DEFAULT_PAGE_SIZE = 10;

export default function LineagePreviewCard({
    name,
    urn,
    isRemoved,
    logoUrl,
    logoComponent,
    url,
    type,
    typeIcon,
    platform,
    platformInstanceId,
    // TODO(Gabe): support qualifier in the new preview card
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    owners,
    topUsers,
    snippet,
    insights,
    glossaryTerms,
    container,
    deprecation,
    titleSizePx,
    externalUrl,
    entityTitleSuffix,
    onClick,
    degree,
    parentContainers,
    parentEntities,
    platforms,
    logoUrls,
    previewType,
    technicalName,
    newWindow,
    health,
    fineGrainedLineages,
    fieldFilter,
    paths,
    upstreamLineages,
}: Props) {
    // sometimes these lists will be rendered inside an entity container (for example, in the case of impact analysis)
    // in those cases, we may want to enrich the preview w/ context about the container entity
    const { entityData } = useEntityData();
    const [currentPage, setCurrentPage] = useState(0);
    const ABBREVIATED_LIMIT = 80;
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
    const insightViews: Array<ReactNode> = [
        ...(insights?.map((insight) => (
            <>
                <InsightIconContainer>{insight.icon}</InsightIconContainer>
                <InsightsText>{insight.text}</InsightsText>
            </>
        )) || []),
    ];
    const downstreamLineages = fineGrainedLineages;
    const [expanded, setExpanded] = useState<Record<number, boolean>>({});
    const { lineageDirection } = useContext(LineageTabContext);

    const generateUpstreamData = (newUpstreamLineages: FineGrainedLineage[] | undefined) => {
        const data: LineageDataType[] = [];
        newUpstreamLineages?.map((item, index) => {
            item.downstreams
                ?.filter((i) => i.urn === entityData?.urn)
                .map((it, index) => {
                    item.upstreams
                        ?.filter((i) => i.urn === urn)
                        .map((i, index) => {
                            data.push({
                                field1Name: i.path || '',
                                field2Name: it.path || '',
                                field3Name: item.transformOperation || '',
                            });
                        });
                });
        });
        return data;
    };

    const generateDownstreamData = (newDownstreamLineages: Maybe<FineGrainedLineage[]> | undefined) => {
        const data: LineageDataType[] = [];
        newDownstreamLineages?.map((item, index) => {
            // iterate through the downstream lineages and find the lineage that matches the current entity
            item.upstreams
                ?.filter((i) => i.urn === entityData?.urn)
                .map((it, index) => {
                    item.downstreams
                        ?.filter((i) => i.urn === urn)
                        .map((i, index) => {
                            data.push({
                                field1Name: it.path || '',
                                field2Name: i.path || '',
                                field3Name: item.transformOperation || '',
                            });
                        });
                });
        });
        return data;
    };

    const [upstreamTableName, setUpstreamTableName] = useState<string | undefined>(
        (technicalName || name)?.toLowerCase(),
    );
    const [downstreamTableName, setDownstreamTableName] = useState<string | undefined>(
        (entityData?.properties?.name || entityData?.name)?.toLowerCase(),
    );
    const [filteredRows, setFilteredRows] = useState<LineageDataType[]>([]);

    useEffect(() => {
        const upstreamData: LineageDataType[] = generateUpstreamData(upstreamLineages);
        const downstreamData: LineageDataType[] = generateDownstreamData(downstreamLineages);
        let filteredRows = lineageDirection === LineageDirection.Upstream ? upstreamData : downstreamData;
        if (fieldFilter) {
            filteredRows = filteredRows.filter((row) => {
                return (
                    row.field1Name.toLowerCase().includes((fieldFilter || '').toLowerCase()) ||
                    row.field2Name.toLowerCase().includes((fieldFilter || '').toLowerCase()) ||
                    row.field3Name?.toLowerCase().includes((fieldFilter || '').toLowerCase())
                );
            });
        }
        setFilteredRows(filteredRows);
        // set the table names based on the lineage direction
        if (lineageDirection === LineageDirection.Upstream) {
            setUpstreamTableName((technicalName || name)?.toLowerCase());
            setDownstreamTableName((entityData?.properties?.name || entityData?.name)?.toLowerCase());
        } else {
            setUpstreamTableName((entityData?.properties?.name || entityData?.name)?.toLowerCase());
            setDownstreamTableName((technicalName || name)?.toLowerCase());
        }
    }, [
        lineageDirection,
        fieldFilter,
        upstreamLineages,
        downstreamLineages,
        technicalName,
        name,
        entityData?.properties?.name,
        entityData?.name,
    ]);

    const removeDuplicates = (arr: string[]) => Array.from(new Set(arr));
    const getFieldNames = (isSecondColumn: boolean) => {
        // get the field names for the filter dropdown
        const fieldNames = isSecondColumn
            ? removeDuplicates(filteredRows.map((data) => data.field2Name))
            : removeDuplicates(filteredRows.map((data) => data.field1Name));
        return removeDuplicates(fieldNames).map((item) => {
            return {
                text: item.toString(),
                value: item.toString(),
            };
        });
    };

    const columns = [
        {
            title: (
                <p>
                    <div className="firstRow">
                        <div className="titleNameDisplay"> {upstreamTableName}</div>
                    </div>
                </p>
            ),
            dataIndex: 'field1Name',
            width: '25%',
            filters: getFieldNames(false),
            onFilter: (value, record) => record.field1Name === value,
            render: (val: string) => {
                return (
                    <Highlight matchStyle={highlightMatchStyle} search={fieldFilter}>
                        {val}
                    </Highlight>
                );
            },
        },
        {
            title: '',
            dataIndex: 'arrow',
            width: '4%',
            render: () => <ArrowRightOutlined />,
        },
        {
            title: (
                <p>
                    <div className="firstRow">
                        <div className="titleNameDisplay">{downstreamTableName}</div>
                    </div>
                </p>
            ),
            width: '25%',
            dataIndex: 'field2Name',
            filters: getFieldNames(true),
            onFilter: (value, record) => record.field2Name === value,
            render: (val: string) => {
                return (
                    <Highlight matchStyle={highlightMatchStyle} search={fieldFilter}>
                        {val}
                    </Highlight>
                );
            },
        },
        {
            title: (
                <p>
                    <div className="firstRow">
                        <div className="titleNameDisplay">Transformation Logic </div>
                    </div>
                </p>
            ),
            width: '46%',
            dataIndex: 'field3Name',
            render: (val: string, record: LineageDataType, index: number) => {
                const overLimit = (val || '').length > ABBREVIATED_LIMIT;
                let abridgedPlainText = overLimit ? `${val.substring(0, ABBREVIATED_LIMIT)}...` : val;
                return (
                    <>
                        {(val && expanded[index]) || !overLimit ? (
                            <>
                                <StyledViewer content={val} readOnly />
                                <ExpandedActions>
                                    {overLimit && (
                                        <ReadLessText
                                            onClick={() => {
                                                setExpanded((prev) => ({ ...prev, [index]: !prev[index] }));
                                            }}
                                        >
                                            Read Less
                                        </ReadLessText>
                                    )}
                                </ExpandedActions>
                            </>
                        ) : (
                            <TextContainer>
                                {abridgedPlainText}
                                {overLimit && (
                                    <Typography.Link
                                        onClick={() => {
                                            setExpanded((prev) => ({ ...prev, [index]: !prev[index] }));
                                        }}
                                    >
                                        Read More
                                    </Typography.Link>
                                )}
                            </TextContainer>
                        )}
                    </>
                );
            },
        },
    ];
    if (snippet) {
        insightViews.push(snippet);
    }
    const { contentRef, isContentTruncated } = useContentTruncation(container);

    const uniqueOwners = getUniqueOwners(owners);

    const PADUTerm =
        glossaryTerms?.terms?.find((term) => term.term?.urn.includes('urn:li:glossaryTerm:padurating'))?.term
            ?.properties?.name || '';

    return (
        <div style={{ width: '100%' }}>
            <TitleContainer>
                {isRemoved && (
                    <DeletedButton>
                        <Button
                            type="text"
                            style={{
                                fontSize: '12px',
                                fontStyle: 'normal',
                                fontWeight: 400,
                                color: 'var(--hcpui-library-red-red-400, #D63D43)',
                            }}
                        >
                            <Tooltip title="Dataset was deleted from the source platform">Source deleted</Tooltip>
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
                    parentContainers={parentContainers?.containers}
                    parentEntities={parentEntities}
                    parentContainersRef={contentRef}
                    areContainersTruncated={isContentTruncated}
                    PADUTerm={PADUTerm}
                />
            </TitleContainer>
            <PreviewContainer>
                <div>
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
                        ) : (
                            <EntityTitle $titleSizePx={titleSizePx} $color="808080">
                                {name || ' '}
                            </EntityTitle>
                        )}
                        {deprecation?.deprecated && (
                            <DeprecationPill deprecation={deprecation} urn="" showUndeprecate={false} />
                        )}
                        {health && health.length > 0 ? <EntityHealth baseUrl={url} health={health} /> : null}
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
                    <div className="editableNameDisplay">{(technicalName || '')?.toLowerCase()}</div>
                    <div>
                        {degree !== undefined && degree !== null && (
                            <Tooltip
                                title={`This entity is a ${getNumberWithOrdinal(degree)} degree connection to ${
                                    entityData?.name || 'the source entity'
                                }`}
                            >
                                <PlatformText>{getNumberWithOrdinal(degree)}</PlatformText>
                            </Tooltip>
                        )}
                    </div>
                </div>
                <div>
                    {topUsers && topUsers?.length > 0 && (
                        <UserListContainer>
                            <UserListTitle strong>Top Users</UserListTitle>
                            <div>
                                <ExpandedActorGroup actors={topUsers} max={2} />
                            </div>
                        </UserListContainer>
                    )}
                    {(topUsers?.length || 0) > 0 && (uniqueOwners?.length || 0) > 0 && (
                        <UserListDivider type="vertical" />
                    )}
                    {uniqueOwners && uniqueOwners?.length > 0 && (
                        <UserListContainer>
                            <UserListTitle strong>Owners</UserListTitle>
                            <div>
                                <ExpandedActorGroup actors={uniqueOwners.map((owner) => owner.owner)} max={2} />
                            </div>
                        </UserListContainer>
                    )}
                </div>
            </PreviewContainer>
            <div>
                {filteredRows.length > 0 && (
                    <StyledTable
                        dataSource={filteredRows}
                        columns={columns as ColumnTypes}
                        bordered
                        size="large"
                        pagination={{
                            pageSize,
                            current: currentPage + 1,
                            onChange: (page) => {
                                setCurrentPage(page - 1);
                            },
                            showSizeChanger: true,
                            onShowSizeChange: (current, size) => {
                                setCurrentPage(0);
                                setPageSize(size);
                            },
                        }}
                    />
                )}
            </div>
        </div>
    );
}
