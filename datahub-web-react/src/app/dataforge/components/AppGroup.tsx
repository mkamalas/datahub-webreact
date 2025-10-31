import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Row, Select, Spin } from 'antd';
import { useGetAideApplicationsQuery, useGetResourceGroupsQuery } from '../../../graphql/dataPlatform.generated';
import { ValidationBox } from '../dataUsageRights/ValidationsBox';
import { useGetAideAccount } from '../useGetAideAccount';
import { DownOutlined } from '@ant-design/icons';
import { NewStyledButton } from '../../shared/styleUtils';
import Icon from '../../../images/Icon.png';
import { isJsonString } from '../shared';
import { EntityType, GlossaryTerm } from '../../../types.generated';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { Identity } from '../../context/CustomUserContextState';

interface OnChangeHandler {
    (e): void;
}
interface AppGroupProps {
    onChange?: OnChangeHandler;
    value?: any;
    disabled?: boolean;
    placeholderValue?: string;
    originalValue?: any;
    currentUser?: string;
    onLoadingComplete?: any;
    userDataAccessGroups?: Identity[];
}
export const AppGroupsSelect = ({
    onChange,
    value,
    disabled,
    placeholderValue,
    originalValue,
    currentUser,
    onLoadingComplete,
    userDataAccessGroups
}: AppGroupProps): JSX.Element => {
    const [results, setResults] = useState(undefined as any);
    const [loading, setLoading] = useState(true);
    const [showValidationError, setShowValidationError] = useState(false);
    const [aideCompliant, setAideCompliance] = useState(true);
    const [selectedAideID, setSelectedAideID] = useState('');

    const [showNoRGValidationError, setShowNoRGValidationError] = useState(false);

    const { glossaryData, isAideCompliant, loadingAide, aideError } = useGetAideAccount(
        selectedAideID || '',
        !selectedAideID,
    );

    useEffect(() => {
        if (originalValue !== undefined && originalValue !== null && originalValue.length > 0 && !loading && !!results) {
            setSelectedAideID(JSON.parse(originalValue)?.urn || '');

            const appGroupOpts = getData(results, originalValue);
            const application = getOriginalValueOptFromOptions(appGroupOpts, originalValue);
            onChange?.(application?.value || '');
        }
    }, [originalValue, results]);

    useEffect(() => {
        if (!loadingAide && !aideError) {
            setAideCompliance(isAideCompliant);
        }
    }, [loadingAide, aideError, glossaryData, isAideCompliant]);
    const applicationsIDs: string[] = []
    const applicationsWithResourceGroups: string[] = []

    const {
        loading: rgLoading,
        data: rgList,
        error: rgError,
    } = useGetResourceGroupsQuery({
        variables: {
            // userUrn: "urn:li:corpuser:mkamalas",
            userUrn: currentUser,
        },
        skip: !currentUser,
    });

    rgList?.getResourceGroups?.forEach((rec) => {
        const currentVal = `${rec?.askId}:${rec?.application}` || ""
        if (!applicationsIDs.includes(currentVal)) {
            applicationsIDs.push(currentVal || "");
        }

        if (rec?.askId != null && !applicationsWithResourceGroups.includes(rec?.askId)) {
            applicationsWithResourceGroups.push(rec?.askId || "")
        }
    });

    const {
        loading: aideLoading,
        data: aideList,
        error: aideerror,
    } = useGetAideApplicationsQuery({
        variables: {
            userUrn: currentUser,
        },
        skip: !currentUser,
    });

    aideList?.getAideApplications?.forEach((record) => {
        if (record != null && !applicationsIDs.includes(record)) {
            applicationsIDs.push(record || "");
        }
    });

    const askIdsToSearch: string[] = [];
    userDataAccessGroups?.forEach((record) => {
        if (record?.isAdmin && record?.askId != null && !applicationsWithResourceGroups.includes(record?.askId)) {
            askIdsToSearch.push(record?.askId || "");

            // as user is part of a DAG, by default it has
            // a resource group and a parent application
            applicationsWithResourceGroups.push(record?.askId || "");
        }
    });

    const { data: applicationsData, loading: loadingApplications, error: applicationsError } = useGetSearchResultsQuery({
        variables: {
            input: {
                type: EntityType.GlossaryTerm,
                query: '*',
                orFilters: [{
                    and: [
                        {
                            field: 'name',
                            values: [...new Set(askIdsToSearch)],
                        },
                        {
                            field: 'parentNode',
                            values: ['urn:li:glossaryNode:ApplicationId'],
                        }
                    ]
                }],
            }
        },
        skip: !askIdsToSearch || askIdsToSearch.length === 0,
    });

    useEffect(() => {
        if (loadingApplications || applicationsError) {
            return;
        }

        applicationsData?.search?.searchResults?.forEach((record) => {

            const appGt = record?.entity as GlossaryTerm;
            if (record != null && !applicationsIDs.includes(record?.entity?.urn)) {
                const currentVal = `${appGt?.properties?.name}:${appGt?.properties?.description}` || ""
                applicationsIDs.push(currentVal || "");
            }
        });

        setResults(applicationsIDs);
        setLoading(false);
    }, [applicationsData]);

    useMemo(() => {
        if (applicationsIDs != undefined && applicationsIDs.length > 0
            && aideError == undefined && rgError == undefined) {
            setResults(applicationsIDs);
            setLoading(false);
            setShowValidationError(false);
        }
        else {
            setShowValidationError(true);
        }
    }, [aideList, rgList, applicationsData]);

    useEffect(() => {

        if (!loading && !aideLoading && !rgLoading) {
            handleChange();
        }

    }, [rgList, aideList]);


    const handleChange = () => {
        onLoadingComplete?.(true);
    }

    const appGroupChange = (appID) => {
        setSelectedAideID(JSON.parse(appID)?.urn || '');
        onChange?.(appID);

        if (!applicationsWithResourceGroups.includes(JSON.parse(appID)?.urn)) {
            setShowNoRGValidationError(true);
        } else {
            setShowNoRGValidationError(false);
        }
    };

    function getOriginalValueOptFromOptions(options, originalVal) {
        const originalUrn = JSON.parse(originalVal)?.urn;

        return options?.filter((record) => {
            const recordUrn = isJsonString(record?.value) ? JSON.parse(record?.value)?.urn : record?.value?.urn;
            return recordUrn === originalUrn;
        })?.[0] || []
    }

    function getData(output: any, originalValue: any): any {
        if (
            output?.length == undefined &&
            originalValue !== undefined &&
            originalValue !== null &&
            originalValue.length > 0
        ) {
            return [{
                value: originalValue,
                label:
                    JSON.parse(originalValue).name.concat(' ').concat(JSON.parse(originalValue).description || 'NA')
            }];
        }

        if (output?.length === 0) {
            return [
                {
                    label: 'You must be an application owner OR Admin / Contributor for the application in console',
                    disabled: true,
                },
            ];
        }

        return output
            ?.map((record) => ({
                value: JSON.stringify({
                    urn: record?.split(":")?.[0] || 'NA',
                    name: record?.split(":")?.[0] || 'NA',
                    description:
                        record?.split(":")?.[1] || 'NA',
                }),
                label: record?.split(":")?.[0]
                    .concat(' ')
                    .concat(record?.split(":")?.[1] || 'NA'),
            }));
    }

    return (
        <div>
            <Modal
                open={aideError != undefined || rgError != undefined}
                keyboard
                closable
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
                style={{ width: '620px' }}
            >
                <img src={Icon} alt="icon" className="error-img" />
                <h1 className="dataset-modal-title">Error</h1>
                {/* <hr/> */}
                <p className="dataset-modal-content" style={{
                    width: '465px',
                    height: '120px',
                    paddingLeft: '28px',
                    fontFamily: 'Graphik UHG',
                    fontStyle: 'normal',
                    fontSize: '16px',
                    color: '#1B2F41',

                }}>
                    <br /> Error retrieving resource groups and applications. Please try refreshing the page.
                    If error persists, please reach out to  <a href='https://hive.hcp.uhg.com/'
                        style={{ color: '#1890ff' }}>Data Catalog Support.</a><br />

                </p>
                <Row style={{ justifyContent: 'flex-end' }}>
                    <NewStyledButton
                        isPrimary={true}
                        baseColor="#0066F5"
                        size="large"
                        id='product-detail-subscribe-confirm'
                        style={{ fontWeight: 'bold' }}
                        onClick={() => window.location.reload()}
                    >
                        Reload the page
                    </NewStyledButton>
                </Row>
            </Modal>
            <Spin spinning={loading || aideLoading || loadingApplications || rgLoading} style={{ width: '50%' }}>
                {!loading && !aideLoading && !rgLoading && (
                    <Select
                        size="large"
                        style={{ borderRadius: '4px', border: '1px solid #1B2F41' }}
                        className="askIdStyle"
                        showSearch
                        options={getData(results, originalValue)}
                        filterOption={(input, option) =>
                            !!option?.value?.toString()?.toLowerCase()?.includes?.(input.toLowerCase())
                        }
                        notFoundContent={loading ? <Spin size="small" /> : null}
                        value={value || originalValue ? value || originalValue : undefined}
                        disabled={disabled}
                        onChange={appGroupChange}
                        suffixIcon={<DownOutlined />}
                        placeholder={placeholderValue || ''}
                    />
                )}
                {
                    showValidationError && !loading && !aideLoading && !rgLoading && <ValidationBox id="no-app-groups" />
                }
                {
                    (value !== undefined) && !aideCompliant && <ValidationBox id="aide-non-compliant" />
                }
                {
                    showNoRGValidationError && <ValidationBox id="no-res-group" isInfo={true} />
                }
            </Spin>
        </div>
    );
};