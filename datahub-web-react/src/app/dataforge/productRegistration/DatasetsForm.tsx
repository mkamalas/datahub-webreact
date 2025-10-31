import { useApolloClient } from '@apollo/client';
import { Col, Divider, Form, Image, Row, message } from 'antd';
import React, { useContext, useState, useEffect } from 'react';
import styled from 'styled-components/macro';
import { NewStyledButton } from '../../shared/styleUtils';
import { ViewDatasetSelection } from '../components/ViewDatasetSelection';
import DataProductContext, {
    checkDuplicateProduct,
    formInputRules,
    useEditedDataProduct,
    useFieldEditor,
    useOriginalDataProduct,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';
import { DataPlatformInstanceRec } from '../shared';
import { SecureInformation } from '../components/SecureInformation';
import { useGetSearchResultsQuery } from '../../../graphql/search.generated';
import { DataPlatformInstance, EntityType } from '../../../types.generated';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

type DatasetsFormProps = {
    isPublished: boolean;
    isProductVersionEnabled: boolean;
    allowEdit: boolean;
    datasetUrn: string;
    onNextClick: () => any;
    onDatasetsChange: (datasets: string[]) => void;
    origin: string;
    dcapLoading: boolean; 
    handleCancel: () => any | undefined;
    datasetDcapDetails?: any[];
    refetchGlossaryTerms: () => void;
};

export const DatasetsForm = ({
    isPublished,
    isProductVersionEnabled,
    allowEdit,
    onNextClick,
    onDatasetsChange,
    origin,
    dcapLoading,
    datasetDcapDetails = [],
    refetchGlossaryTerms,
}: DatasetsFormProps): JSX.Element => {
    const [form] = Form.useForm();
    const client = useApolloClient();
    const editors = {
        datasets: useFieldEditor('datasets'),
        modalities: useFieldEditor('modalities'),
    };
    const { changeTab } = useContext(DataProductContext);
    const modifiedProduct = useEditedDataProduct();
    const originalProduct = useOriginalDataProduct();
    const [modalVisible, setModalVisible] = useState<boolean>(false);
    const formItemLayout = {
        labelCol: { span: 12 },
        wrapperCol: { span: 8 },
    };
    const onSubmit = async () => {
        let bDuplicateName = false;
        if (modifiedProduct?.name?.trim().toLowerCase() !== originalProduct?.name?.trim().toLowerCase()) {
            bDuplicateName = await checkDuplicateProduct(client, modifiedProduct?.name?.trim()).then(
                (result) => result,
            );
        }
        const errors = validateDataProduct(modifiedProduct, 2, bDuplicateName);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        onNextClick?.(); // enable tab
        onDatasetsChange(editors.datasets.current ?? []);
    };

    const [uniqueDataPlatformInstanceUrns, setuniqueDataPlatformInstanceUrns] = useState<string[]>([]);
    useEffect(() => {
        const uniqueDPIUrns: string[] = [];
        const datasets: string[] = editors.datasets.current || [];
        datasets.forEach((dataset) => {
            const datasetObj = JSON.parse(dataset);
            if (datasetObj?.platformInstanceUrn && !uniqueDPIUrns.includes(datasetObj?.platformInstanceUrn)) {
                uniqueDPIUrns.push(datasetObj?.platformInstanceUrn);
            }
        });
        setuniqueDataPlatformInstanceUrns(uniqueDPIUrns);
    }, [editors.datasets.current]);

    const {
        loading: dpiLoading,
        error: dpiError,
        data: dpiData,
    } = useGetSearchResultsQuery({
        skip: !uniqueDataPlatformInstanceUrns,
        variables: {
            input: {
                type: EntityType.DataPlatformInstance,
                query: '*',
                start: 0,
                count: 10000,
                orFilters: [
                    {
                        and: [
                            {
                                field: 'urn',
                                values: [...(uniqueDataPlatformInstanceUrns || '')],
                            },
                        ],
                    },
                ],
            },
        },
    });

    const [secureBackedDataProductModalities, setSecureBackedDataProductModalities] = useState<
        DataPlatformInstanceRec[]
    >([]);
    useEffect(() => {
        if (dpiLoading || dpiError) {
            return;
        }

        const existingSecureBackedDPM = secureBackedDataProductModalities.map((rec) => rec.urn);

        let uniqueDataProductModalitiesList: DataPlatformInstanceRec[] = [];
        dpiData?.search?.searchResults
            .map((result) => result.entity as DataPlatformInstance)
            .map((rec) => {
                if (rec.properties?.secureBackedDataProducts && !existingSecureBackedDPM.includes(rec.urn)) {
                    uniqueDataProductModalitiesList.push({
                        urn: rec.urn,
                        dataPlatformInstanceId: rec.instanceId,
                        dataPlatformUrn: rec.platform.urn,
                        dataPlatformDisplayName: rec.platform.properties?.displayName || '',
                        secureBackedDataProducts: rec.properties?.secureBackedDataProducts || false,
                    } as DataPlatformInstanceRec);
                }
                return null;
            }) || [];

        const uniqueDataProductModalitiesListUrns =
            dpiData?.search?.searchResults
                .map((result) => result.entity as DataPlatformInstance)
                .map((rec) => rec.urn) || [];
        uniqueDataProductModalitiesList = [...secureBackedDataProductModalities, ...uniqueDataProductModalitiesList];

        const secureBackedModalities: DataPlatformInstanceRec[] = [];
        uniqueDataProductModalitiesList.map((res) => {
            if (uniqueDataProductModalitiesListUrns.includes(res.urn)) {
                secureBackedModalities.push(res);
            }
            return null;
        });

        setSecureBackedDataProductModalities(secureBackedModalities);
    }, [dpiData, dpiLoading, dpiError]);

    return (
        <>
            <div>
                <Form
                    form={form}
                    layout="vertical"
                    {...formItemLayout}
                    fields={[
                        { name: 'datasets', value: editors.datasets.current },
                        { name: 'modalities', value: editors.modalities.current },
                    ]}
                    onFieldsChange={(fields) => {
                        fields.forEach(({ name, value }) => {
                            editors[name as string].updateField(value);
                        });
                    }}
                    onFinish={onSubmit}
                >
                    <div className="AdditionalFields">
                        <h1 className="heading">Datasets</h1>
                        <Divider className="form-divider-large" />
                        <Form.Item
                            name="datasets"
                            label={<></>}
                            rules={formInputRules.datasets}
                            style={{ display: 'none' }}
                        />
                        <div className="table-style">
                            <ViewDatasetSelection
                                form={form}
                                hideSelect={false}
                                disabled={!allowEdit}
                                isPublished={isPublished}
                                setModalVisible={setModalVisible}
                                modalVisible={modalVisible}
                                isProductVersionEnabled={isProductVersionEnabled}
                                showDeleteButton={true}
                                bulkDeleteFlag={true}
                                datasetDcapDetails={datasetDcapDetails}
                                dcapLoading={dcapLoading}
                                refetchGlossaryTerms={refetchGlossaryTerms}
                            />
                        </div>

                        {secureBackedDataProductModalities.length > 0 ? (
                            <>
                                <Form.Item name="modalities" />
                                <div className="DatasetSelectModalStyle">
                                    <div className="DatasetSelectTableStyle">
                                        <SecureInformation
                                            originalModalities={editors.modalities.original || []}
                                            modalities={secureBackedDataProductModalities}
                                            isProductVersionEnabled={isProductVersionEnabled}
                                            isPublished={isPublished}
                                            onSecureRolesSelect={(roles) => {
                                                // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                                                // @ts-ignore
                                                editors.modalities.updateField(roles);
                                                form.setFields([
                                                    {
                                                        name: 'modalities',
                                                        errors: [''],
                                                    },
                                                ]);
                                            }}
                                        />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <></>
                        )}
                    </div>
                    {allowEdit && (
                        <div>
                            <Row
                                style={{
                                    justifyContent: 'space-between',
                                    marginRight: '20px',
                                    marginTop: '50px',
                                    marginBottom: '100px',
                                }}
                            >
                                <Col>
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            isPrimary={false}
                                            baseColor="#0066f5"
                                            onClick={() => changeTab('aboutProduct')}
                                            id="register-product-datasets-back-button"
                                        >
                                            Back
                                        </NewStyledButton>
                                    )}
                                </Col>
                                <Col className="proceed-button-class">
                                    {origin && origin === 'registration' && (
                                        <NewStyledButton
                                            disabled={dcapLoading}
                                            isPrimary
                                            baseColor="#0066f5"
                                            htmlType="submit"
                                            id="register-product-datasets-continue-button"
                                        >
                                            Continue
                                        </NewStyledButton>
                                    )}
                                </Col>
                            </Row>
                        </div>
                    )}
                </Form>
            </div>
        </>
    );
};
