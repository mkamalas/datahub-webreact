/** Optum Custom Component Code */
import { Tooltip, Spin } from "antd";
import { BookOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { ColumnType } from "rc-table/lib/interface";
import { useState, useEffect, useMemo } from "react";
import Highlight from 'react-highlighter';
import { DataProduct, EntityType, FilterOperator } from "../../../../../../types.generated";
import { useGetSearchResultsForMultipleQuery, useGetSearchResultsQuery, useGetSearchResultsForMultipleDatasetsQuery } from '../../../../../../graphql/search.generated';
import { StyledTable } from "@app/entity/shared/components/styled/StyledTable";
import { urlEncodeUrn } from "@app/entityV2/shared/utils";
import { MAX_COUNT_VAL } from '@app/searchV2/utils/constants';
import { DATA_PROTECTION_GLOSSARY_TERM_URN_PREFIX, GLOSSARY_URN_PREFIX } from '@app/shared/textUtil';
import { StyledLink } from '@app/shared/styleUtils';
import { useGetDcapAssociatedPoliciesQuery, useGetDataProductsForDcapQuery } from "../../../../../../graphql/dataPlatform.generated";

/** Ellipsis style for table cells */
const ellipsisStyle = {
    overflow: 'hidden' as const,
    textOverflow: 'ellipsis' as const,
    whiteSpace: 'nowrap' as const,
    width: '100%',
    maxWidth: "100%",
    display: 'block' as const
};

/** Extract dataset URNs from array of objects or strings */
export function getDatasetUrns(datasets: any[]): string[] {
    if (!Array.isArray(datasets) || datasets.length === 0) return [];
    return datasets
        .map((ds) => {
            try {
                const obj = typeof ds === 'string' ? JSON.parse(ds) : ds;
                return obj.urn || ds;
            } catch {
                return ds;
            }
        })
        .filter(Boolean);
}

/** Extract unique glossary terms matching a prefix */
export const extractUniqueTerms = (terms: any[], filterKeyword: string): string[] => {
    if (!Array.isArray(terms) || !terms || terms.length === 0) return [];
    return Array.from(
        new Set(
            terms
                .filter((term: any) => term.term?.urn.startsWith(filterKeyword))
                .map((term: any) => term.term.urn.replace(GLOSSARY_URN_PREFIX, ""))
        )
    );
};

/** Filter dataset details for those with data protection glossary terms */
export function extractAndFilterDatasetDetails(datasets: any[]): any[] {
    if (!Array.isArray(datasets) || datasets.length === 0) return [];
    return datasets
        .map((ds) => {
            try {
                const obj = typeof ds === "string" ? JSON.parse(ds) : ds;
                const entity = obj?.entity || {};
                const glossaryTerms = entity?.glossaryTerms?.terms || [];
                const editableSchemaFieldInfo = entity?.editableSchemaMetadata?.editableSchemaFieldInfo || [];
                const datasetLevelTerms = extractUniqueTerms(glossaryTerms, DATA_PROTECTION_GLOSSARY_TERM_URN_PREFIX);
                const fieldLevelTerms = extractUniqueTerms(
                    editableSchemaFieldInfo?.flatMap((field: any) => field?.glossaryTerms?.terms || []) || [],
                    DATA_PROTECTION_GLOSSARY_TERM_URN_PREFIX
                );
                const overallUniqueGlossaryTerms = Array.from(new Set([...datasetLevelTerms, ...fieldLevelTerms]));
                if (overallUniqueGlossaryTerms.length > 0) {
                    return {
                        urn: entity?.urn || "Unknown URN",
                        name: entity?.properties?.name || "Unknown Name",
                        allAssociatedTags: overallUniqueGlossaryTerms,
                    };
                }
                return null; // Skip if no terms are found
            } catch {
                return null; // Skip invalid datasets
            }
        })
        .filter(Boolean); // Remove null or undefined values
}

/** Extract dataset URNs from modalities array */
export function getDatasetUrnsFromModalities(modalities: any[]): string[] {
    if (!Array.isArray(modalities) || modalities.length === 0) return [];
    return modalities.flatMap((modality) => getDatasetUrns(modality?.datasets ?? []));
}

/** Fetch dataset details for given URNs */
export function getDatasetDetailsFromUrn(datasetsUrns: string[], fetchDcapPolicy: boolean = false) {
    const {
        loading,
        data,
        error,
        refetch: refetchRequests,
    } = useGetSearchResultsForMultipleDatasetsQuery({
        variables: {
            input: {
                types: [],
                query: '*',
                orFilters: [
                    {
                        and: [
                            { field: 'urn', values: datasetsUrns },
                            { field: 'glossaryTerms', condition: FilterOperator.Contain, values: ["data_protection"] }
                        ],
                    },
                ],
                start: 0,
                count: MAX_COUNT_VAL,
            },
        },
        skip: !datasetsUrns?.length,
        fetchPolicy: 'cache-first',
    });

    const dcapDatasetUrns = useMemo(() => {
        return Array.isArray(data?.searchAcrossEntities?.searchResults)
            ? data.searchAcrossEntities.searchResults.map(result => result?.entity?.urn).filter(Boolean)
            : [];
    }, [data]);

    // Extract dataset objects outside of conditional logic
    const datasetObjects = useMemo(() => 
        extractAndFilterDatasetDetails(data?.searchAcrossEntities?.searchResults || []), 
        [data]
    );

    // Always call the hook, but conditionally skip execution
    const {
        loading: policyLoading,
        data: policyData,
        refetch: refetchPolicies,
    } = useGetDcapAssociatedPoliciesQuery({
        variables: { input: { urns: dcapDatasetUrns } },
        skip: !fetchDcapPolicy || !dcapDatasetUrns?.length,
        fetchPolicy: 'cache-first',
    });

    // Filter and return dataset objects that have policies
    const filteredDatasetObjects = useMemo(() => {
        
        // If not fetching DCAP policy, just return all dataset objects
        if (!fetchDcapPolicy) return datasetObjects;

        // If fetching DCAP policy but no policy data, return empty array
        const policies = policyData?.getDCAPAssociatedPolicies?.policies;
        if (!Array.isArray(policies) || policies.length === 0) return [];

        // If no dataset objects, return empty array
        if (!Array.isArray(datasetObjects) || datasetObjects.length === 0) return [];

        // Build map: tag -> Set of dataset URNs that have a policy for this tag
        const tagToDatasetUrnsWithPolicy: Record<string, Set<string>> = {};
        policies.forEach(policy => {
            if (policy?.tag && policy?.resource && policy?.policy_summary?.length > 0) {
                // Create a unique key based on resource properties
                const resourceKey = `${policy.resource.database}.${policy.resource.schema}.${policy.resource.table}`;
                
                // Find matching datasets for this resource
                const matchingDatasets = datasetObjects.filter(dataset => {
                    const datasetUrn = dataset.urn.toLowerCase();
                    return datasetUrn.includes(resourceKey.toLowerCase());
                });
                
                if (!tagToDatasetUrnsWithPolicy[policy.tag]) {
                    tagToDatasetUrnsWithPolicy[policy.tag] = new Set();
                }
                
                // Add matching dataset URNs to the set for this tag
                matchingDatasets.forEach(dataset => {
                    tagToDatasetUrnsWithPolicy[policy.tag].add(dataset.urn);
                });
            }
        });

        // Only include datasets that have a tag AND the policy applies to this dataset
        return datasetObjects.filter(dataset => 
            dataset?.urn && 
            dataset?.allAssociatedTags?.some((tag: string) => 
                tagToDatasetUrnsWithPolicy[tag]?.has(dataset.urn)
            )
        );
    }, [fetchDcapPolicy, datasetObjects, policyData]);

    return { 
        loading: loading || (fetchDcapPolicy ? policyLoading : false), 
        data: filteredDatasetObjects,
        error, 
        refetchRequests,
        refetchPolicies: fetchDcapPolicy ? refetchPolicies : undefined,
        policyData: fetchDcapPolicy ? policyData : undefined
    };
}

/** Hook: fetch dataset DCAP details for given URNs */
export function useDatasetDcapDetails(urn: string | string[], fetchDcapPolicy: boolean = false) {
    // Memoize URN array conversion for performance
    const urnsArray = useMemo(() => {
        if (typeof urn === 'string') return [urn];
        if (Array.isArray(urn)) return urn.filter(Boolean); // Remove falsy values
        return [];
    }, [urn]);

    const { 
        loading: datasetLoading, 
        data: datasetData, 
        error: datasetError, 
        policyData,
        refetchRequests,
        refetchPolicies, 
    } = getDatasetDetailsFromUrn(urnsArray, fetchDcapPolicy);

    // Memoize processed data instead of using state
    const datasetDcapDetails = useMemo(() => {
        return datasetData;
    }, [datasetData]);

    // Extract and memoize policy details properly
    const policyDetails = useMemo(() => {
        return policyData;
    }, [policyData]);

    const refetchAll = async () => {
        const promises = [refetchRequests()];
        if (refetchPolicies) {
            promises.push(refetchPolicies());
        }
        await Promise.all(promises);
    }

    return { 
        loading: datasetLoading, 
        error: datasetError, 
        datasetDcapDetails, 
        policyDetails,
        refetchGlossaryTerms: refetchAll,
        fetchPolicy: 'cache-first',
    };
}

/** Product map entry type */
export type ProductMapEntry = {
    name: string;
    version: string;
    dcapDatasetsDetails?: { urn: string, name: string | null, allAssociatedTags: string[] }[];
};

/** Parse DataProduct objects */
function parseDataProducts(products: any[]): any[] {
    if (!Array.isArray(products)) return [];
    return products
        .map((item) => ({ ...item, modalities: item.modalities }))
        .filter((dp) => !!dp);
}

/** Hook: build product map and dataset details for DataProduct objects */
export function useProductMap(products: any[]) {
    const allProductUrns = useMemo(() => (
        products.flatMap(product =>
            product?.productUrn || product?.dataProductUrn || product?.urn
                ? [product?.productUrn || product?.dataProductUrn || product?.urn]
                : []
        )
    ), [products]);
    const { data: allDataProducts } = useGetDataProductsForDcapQuery ({
        variables: { urns: allProductUrns },
    })
    const parsedProducts = useMemo(() => parseDataProducts(allDataProducts?.entities || []), [allDataProducts]);
    const allDatasetUrns = useMemo(() => (
        parsedProducts.flatMap(product => {
            const modalitiesArray = Array.isArray(product?.modalities?.modalities)
                ? product.modalities.modalities
                : [];
            return getDatasetUrnsFromModalities(modalitiesArray);
        })
    ), [parsedProducts]);
    
    const { loading, data, policyData } = getDatasetDetailsFromUrn(allDatasetUrns);

    // Memoize processed data instead of using state
    const allDcapDatasetDetails = useMemo(() => {
        return Array.isArray(data) ? data : [];
    }, [data]);

    // Extract and memoize policy details properly
    const policyDetails = useMemo(() => {
        return policyData;
    }, [policyData]);
    
    const productMap = useMemo(() => {
        if (allDcapDatasetDetails) {
            const map: Record<string, ProductMapEntry> = {};
            parsedProducts.forEach(product => {
                const modalitiesArray = Array.isArray(product?.modalities?.modalities)
                    ? product.modalities.modalities
                    : [];
                const datasetUrns = getDatasetUrnsFromModalities(modalitiesArray);
                const productDcapDatasetsDetails = allDcapDatasetDetails.filter(d => Array.isArray(datasetUrns) && datasetUrns.includes(d.urn));
                map[product.urn || product.productUrn || product.dataProductUrn] = {
                    name: product.name || product.productName || product.properties?.productName || "",
                    version: product.version || product.properties?.productVersion || "",
                    dcapDatasetsDetails: productDcapDatasetsDetails,
                };
            });
            return map;
        }
        return {};
    }, [parsedProducts, allDcapDatasetDetails, loading, data]);
    return { productMap, allDcapDatasetDetails, loading, policyDetails };
}

/** Props for DataAccessPoliciesTab */
type DataAccessPoliciesTabProps = {
    productMapEntry?: Record<string, ProductMapEntry>;
    datasetObjects?: any[];
    policyDetails?: any[] | any; // Can be either array of policies or query result object
};

/** Data Access Policies Table for datasets */
export const DataAccessPoliciesTab = ({
    productMapEntry,
    datasetObjects = [],
    policyDetails = [],
}: DataAccessPoliciesTabProps): JSX.Element => {
    
    // Check if policyDetails is provided and has data
    const hasPolicyDetails = policyDetails?.getDCAPAssociatedPolicies?.policies?.length > 0;
    
    // Always memoize dataset URNs - moved outside conditional
    const allDatasetUrns = useMemo(() => getDatasetUrns(datasetObjects), [datasetObjects]);
    
    // Always call the hook, but conditionally skip execution
    const {
        loading: policyLoading,
        data: dcapPolicyData,
    } = useGetDcapAssociatedPoliciesQuery({
        variables: { input: { urns: allDatasetUrns } },
        skip: hasPolicyDetails || allDatasetUrns.length === 0,
        fetchPolicy: 'cache-first',
    });

    // Determine final policy data and loading state
    const policyData = hasPolicyDetails ? policyDetails : dcapPolicyData;
    const dcapPolicyLoading = !hasPolicyDetails && policyLoading;

    // Group datasets by associated tags
    const allDatasets = useMemo(() => {
        const datasets: { [key: string]: string[] } = {};
        datasetObjects.forEach((dataset) => {
            dataset.allAssociatedTags.forEach((tag: string) => {
                if (!datasets[tag]) datasets[tag] = [];
                datasets[tag].push(dataset.urn);
            });
        });
        return datasets;
    }, [datasetObjects]);

    // Build table data for policies
    const tableData = useMemo(() => {
        // Handle different policyData types
        let actualPolicies;
        
        if (Array.isArray(policyData)) {
            // If policyData is already an array (from policyDetails prop)
            actualPolicies = policyData;
        } else if (policyData?.getDCAPAssociatedPolicies?.policies) {
            // If policyData is a query result object
            actualPolicies = policyData.getDCAPAssociatedPolicies.policies;
        } else {
            return [];
        }

        if (!actualPolicies || actualPolicies.length === 0) return [];

        const policiesMap: { [key: string]: any } = {};
        actualPolicies.forEach((element: any) => {
            const tagDatasets = allDatasets[element?.tag] || [];
            if (tagDatasets.length === 0) return;
            element?.policy_summary?.forEach((policy: any) => {
                const policyKey = policy?.name;
                if (!policiesMap[policyKey]) {
                    policiesMap[policyKey] = {
                        key: policyKey,
                        policyName: policy?.name || "",
                        totalDatasets: tagDatasets.length,
                        dataProtectionGlossaryTerms: [],
                        policyDescription: policy?.description || "-",
                        policyAuthor: policy?.author || "",
                        datasets: [...tagDatasets],
                    };
                } else {
                    tagDatasets.forEach((datasetUrn: string) => {
                        if (!policiesMap[policyKey].datasets.includes(datasetUrn)) {
                            policiesMap[policyKey].datasets.push(datasetUrn);
                            policiesMap[policyKey].totalDatasets += 1;
                        }
                    });
                }
                if (!policiesMap[policyKey].dataProtectionGlossaryTerms.includes(element?.tag)) {
                    policiesMap[policyKey].dataProtectionGlossaryTerms.push(element?.tag);
                }
            });
        });
        return Object.values(policiesMap);
    }, [policyData, allDatasets]);

    const [expandedDatasetKeys, setExpandedDatasetKeys] = useState<string[]>([]);
    const isProductMapEntryEmpty = !productMapEntry || Object.keys(productMapEntry).length === 0;

    // Columns for expanded dataset panel
    const datasetPanelColumns = [
        ...(!isProductMapEntryEmpty
            ? [{
                title: "Data Product Name",
                dataIndex: "dataProductName",
                key: "dataProductName",
                width: "30%",
                render: (_: any, record: any) => {
                    const productInfo = Object.values(productMapEntry || {}).find((entry: any) => {
                        if (!Array.isArray(entry?.dcapDatasetsDetails)) return false;
                        return entry.dcapDatasetsDetails.some((ds: any) =>
                            ds?.urn?.trim().toLowerCase() === record?.dataset?.trim().toLowerCase()
                        );
                    });
                    const productName = productInfo?.name;
                    const productVersion = productInfo?.version;
                    const productUrn = Object.keys(productMapEntry || {}).find(key => productMapEntry?.[key] === productInfo);
                    if (!productName) return "-";
                    const fullProductText = `${productName} ${productVersion || ''}`.trim();
                    return (
                        <Tooltip title={fullProductText}>
                            <StyledLink
                                to={`/dataProduct/${urlEncodeUrn(productUrn as string)}`}
                                target="_blank"
                                className="hyperlink"
                                style={{
                                    ...ellipsisStyle,
                                }}
                            >
                                {fullProductText}
                            </StyledLink>
                        </Tooltip>
                    );
                },
            }]
            : []
        ),
        {
            title: "Dataset Name",
            dataIndex: "datasetName",
            key: "datasetName",
            width: "70%",
            render: (text: string, record: any) => (
                <Tooltip title={text}>
                    <StyledLink
                        to={`/dataset/${urlEncodeUrn(record.dataset)}`}
                        target="_blank"
                        className="hyperlink"
                        style={{
                            ...ellipsisStyle,
                        }}
                    >
                        {text}
                    </StyledLink>
                </Tooltip>
            ),
        }
    ];

    // Main table columns for DCAP policies
    const columns: ColumnType<any>[] = [
        {
            title: "Policy Name",
            dataIndex: "policyName",
            key: "policyName",
            width: "20%",
            render: (text: string) => (
                <Tooltip title={text}>
                    <span style={ellipsisStyle}>{text}</span>
                </Tooltip>
            ),
        },
        {
            title: "Total Datasets",
            dataIndex: "totalDatasets",
            key: "totalDatasets",
            width: "10%",
            render: (text: number, record: any) => (
                <div style={{ display: "flex", alignItems: "center" }}>
                    <span
                        style={{
                            cursor: "pointer",
                            marginRight: 8,
                            fontSize: 18,
                            color: "rgb(124, 124, 124)",
                            userSelect: "none",
                            border: "1px solid #d9d9d9",
                            padding: "0 3px",
                            lineHeight: "18px",
                        }}
                        onClick={() => {
                            setExpandedDatasetKeys((prev) =>
                                prev.includes(record.key) ? prev.filter((k) => k !== record.key) : [record.key]
                                // Below is for allowing multiple rows to be expanded at once
                                // (uncomment and replace above line if needed)
                                // prev.includes(record.key)
                                // ? prev.filter((k) => k !== record.key) // Remove key if already expanded
                                // : [...prev, record.key] // Add key to expanded keys
                            );
                        }}
                    >
                        {expandedDatasetKeys.includes(record.key) ? "−" : "+"}
                    </span>
                    <span>{text}</span>
                </div>
            ),
        },
        {
            title: (
                <span style={{ display: "inline-flex", alignItems: "center" }}>
                    Data Protection Glossary Terms
                    <Tooltip
                        title="Data protection glossary terms may be assigned to entire data sets or to individual fields within a data set."
                        placement="top"
                        overlayStyle={{ maxWidth: '385px' }}
                        color="#262626"
                    >
                        <QuestionCircleOutlined
                            style={{
                                fontSize: 16,
                                marginLeft: 4,
                                cursor: "pointer",
                                verticalAlign: "middle",
                            }}
                        />
                    </Tooltip>
                </span>
            ),
            dataIndex: "dataProtectionGlossaryTerms",
            key: "dataProtectionGlossaryTerms",
            width: "25%",
            render: (terms: string[]) => (
                <div style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: "8px",
                    width: "100%"
                }}>
                    {terms.map((term, index) => (
                        <Tooltip
                            key={index}
                            title={term}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    border: "1px solid #d9d9d9",
                                    borderRadius: "20px",
                                    padding: "0px 5px",
                                    overflow: "hidden"
                                }}
                            >
                                <BookOutlined style={{ marginRight: "3px", flexShrink: 0 }} />
                                <Highlight style={{
                                    ...ellipsisStyle,
                                    marginLeft: 0,
                                    flex: 1,
                                    minWidth: 0,
                                    display: 'inline',
                                }}>{term}</Highlight>
                            </div>
                        </Tooltip>
                    ))}
                </div>
            ),
        },
        {
            title: "Policy Description",
            dataIndex: "policyDescription",
            key: "policyDescription",
            width: "35%",
            render: (text: string) => (
                <div style={{
                    width: "100%",
                    wordWrap: "break-word",
                    wordBreak: "break-word",
                    whiteSpace: "normal"
                }}>
                    {text}
                </div>
            ),
        },
        {
            title: "Author",
            dataIndex: "policyAuthor",
            key: "policyAuthor",
            width: "10%",
            render: (text: string) => (
                <Tooltip title={text}>
                    <div style={ellipsisStyle}>
                        {text}
                    </div>
                </Tooltip>
            ),
        },
    ];

    /** Render expanded row for dataset details */
    const expandedRowRender = (record: any) => {
        if (!Array.isArray(record.datasets)) {
            return <div>No datasets available</div>;
        }
        return (
            <div>
                {expandedDatasetKeys.includes(record.key) && (
                    <StyledTable
                        columns={datasetPanelColumns}
                        dataSource={record.datasets.map((datasetUrn: string) => {
                            const obj = datasetObjects.find((d) => d.urn === datasetUrn);
                            let datasetName = obj?.name;
                            if (!datasetName && productMapEntry) {
                                for (const entry of Object.values(productMapEntry)) {
                                    const found = entry.dcapDatasetsDetails?.find((ds: any) => ds.urn === datasetUrn);
                                    if (found) {
                                        datasetName = found.name;
                                        break;
                                    }
                                }
                            }
                            return { dataset: datasetUrn, datasetName: datasetName || "Unknown Dataset" };
                        })}
                        pagination={false}
                        rowKey="dataset"
                        size="large"
                    />
                )}
            </div>
        );
    };

    // Show spinner while loading
    if (dcapPolicyLoading) {
        return (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "200px" }}>
                <Spin size="large" tip="Loading data..." />
            </div>
        );
    }

    return (
        <>
            <style>
                {`
                .ant-table-expanded-row > td {
                    padding: 0 !important;
                    width: 100% !important;
                    box-sizing: border-box;
                }
                .ant-table-tbody > tr > td,
                .ant-table-thead > tr > th {
                    overflow: hidden !important;
                    word-wrap: break-word !important;
                    word-break: break-word !important;
                }
                .ant-table-content table {
                    table-layout: fixed !important;
                    width: 100% !important;
                }
                .ant-table-cell {
                    max-width: 0 !important;
                    overflow: hidden !important;
                }
                `}
            </style>
            <StyledTable
                columns={columns}
                dataSource={tableData}
                pagination={false}
                rowKey="key"
                expandable={{
                    expandedRowRender: record => expandedRowRender(record),
                    rowExpandable: record => record.datasets && record.datasets.length > 0,
                    expandIconColumnIndex: -1,
                    expandedRowKeys: expandedDatasetKeys,
                    fixed: true,
                    indentSize: 0,
                }}
                indentSize={0}
            />
        </>
    );
};