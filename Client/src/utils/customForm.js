import React from 'react';
import {
    Grid,
    GridItem,
    Heading,
    FormLabel,
    Input,
    Text,
    InputLeftElement,
    InputGroup,
    Checkbox,
    Select,
    RadioGroup,
    Radio,
    HStack,
    Slider,
    SliderTrack,
    SliderFilledTrack,
    SliderThumb,
    Box,
    Textarea,
} from '@chakra-ui/react';
import { HSeparator } from 'components/separator/Separator';
import { EmailIcon, PhoneIcon, StarIcon } from '@chakra-ui/icons';

/** Resolve min/max from field.validation (supports legacy index [1]=min, [2]=max). */
const getRangeBounds = (field) => {
    const rules = field?.validation || [];
    const minRule = rules.find((r) => r.min != null);
    const maxRule = rules.find((r) => r.max != null);
    const legacyMin = rules[1]?.value;
    const legacyMax = rules[2]?.value;
    return {
        min: Number(minRule?.value ?? legacyMin ?? 0),
        max: Number(maxRule?.value ?? legacyMax ?? 100),
    };
};

/**
 * Dynamic fields for Lead, Contact, Property (and any module using CustomField config).
 * `leadData` is kept for backward compatibility; prefer `moduleData`.
 */
const CustomForm = ({
    leadData,
    moduleData,
    values,
    handleChange,
    handleBlur,
    errors,
    touched,
    setFieldValue,
}) => {
    const data = moduleData || leadData;

    const renderFieldControl = (field) => {
        const opts = field.options || [];
        const v = values[field.name];

        if (field.type === 'range') {
            const { min: rMin, max: rMax } = getRangeBounds(field);
            const numVal =
                typeof v === 'number' && !Number.isNaN(v)
                    ? v
                    : v != null && v !== ''
                        ? Number(v)
                        : rMin;
            const safeVal = Number.isFinite(numVal) ? Math.min(rMax, Math.max(rMin, numVal)) : rMin;

            return (
                <>
                    <Text fontSize="sm" mb={1}>
                        {safeVal}
                    </Text>
                    <Slider
                        ml={2}
                        aria-label={field.name}
                        colorScheme="yellow"
                        value={safeVal}
                        min={rMin}
                        max={rMax}
                        step={0.1}
                        onChange={(val) => setFieldValue(field.name, val)}
                    >
                        <SliderTrack>
                            <SliderFilledTrack />
                        </SliderTrack>
                        <SliderThumb boxSize={6}>
                            <Box color="yellow.300" as={StarIcon} />
                        </SliderThumb>
                    </Slider>
                </>
            );
        }

        if (field.type === 'radio') {
            return (
                <RadioGroup
                    name={field.name}
                    value={v != null && v !== '' ? String(v) : ''}
                    onChange={(val) => setFieldValue(field.name, val)}
                >
                    <HStack spacing="24px" wrap="wrap">
                        {opts.map((option) => (
                            <Radio key={option._id || option.value} value={String(option.value)}>
                                {option.name}
                            </Radio>
                        ))}
                    </HStack>
                </RadioGroup>
            );
        }

        if (field.type === 'select') {
            return (
                <Select
                    fontSize="sm"
                    id={field.name}
                    name={field.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    value={v ?? ''}
                    fontWeight="500"
                    borderColor={errors?.[field?.name] && touched?.[field?.name] ? 'red.300' : null}
                >
                    <option value="">Select {field.label}</option>
                    {opts.map((option) => (
                        <option key={option._id || option.value} value={option.value}>
                            {option.name}
                        </option>
                    ))}
                </Select>
            );
        }

        if (field.type === 'check') {
            return (
                <Checkbox isChecked={!!v} onChange={() => setFieldValue(field.name, !v)}>
                    {field.label}
                </Checkbox>
            );
        }

        if (field.type === 'textarea') {
            return (
                <Textarea
                    fontSize="sm"
                    id={field.name}
                    name={field.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    value={v ?? ''}
                    rows={4}
                    placeholder={`Enter ${field.label}`}
                    borderColor={errors?.[field?.name] && touched?.[field?.name] ? 'red.300' : null}
                />
            );
        }

        const inputType =
            field.type === 'number' ? 'number' : field.type === 'tel' ? 'tel' : field.type === 'email' ? 'email' : field.type || 'text';

        return (
            <InputGroup>
                {field.type === 'tel' && (
                    <InputLeftElement
                        pointerEvents="none"
                        children={<PhoneIcon color="gray.300" borderRadius="16px" />}
                    />
                )}
                {field.type === 'email' && (
                    <InputLeftElement
                        pointerEvents="none"
                        children={<EmailIcon color="gray.300" borderRadius="16px" />}
                    />
                )}
                <Input
                    fontSize="sm"
                    type={inputType}
                    id={field.name}
                    name={field.name}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    value={v ?? ''}
                    fontWeight="500"
                    placeholder={`Enter ${field.label}`}
                    borderColor={errors?.[field?.name] && touched?.[field?.name] ? 'red.300' : null}
                />
            </InputGroup>
        );
    };

    const renderFieldRow = (field) => {
        const showLabel = field.type !== 'check';
        const req = field.validation?.find((validation) => validation.require);

        return (
            <GridItem colSpan={{ base: 12, sm: 6 }} key={field.name || field._id}>
                {showLabel ? (
                    <FormLabel
                        display="flex"
                        ms="4px"
                        fontSize="sm"
                        fontWeight="500"
                        mb="8px"
                        htmlFor={field.name}
                    >
                        {field.label}
                        {req && <span style={{ color: 'red' }}>*</span>}
                    </FormLabel>
                ) : null}
                {renderFieldControl(field)}
                {touched[field?.name] && errors?.[field?.name] ? (
                    <Text mb="10px" color="red" fontSize="sm" textTransform="capitalize">
                        {errors?.[field?.name]}
                    </Text>
                ) : null}
            </GridItem>
        );
    };

    const fields = data?.fields || [];

    if (!fields.length && !(data?.headings || []).length) {
        return (
            <Text fontSize="sm" color="gray.500">
                No fields configured for this module. Add fields under Admin → Custom fields.
            </Text>
        );
    }

    return (
        <Grid templateColumns="repeat(12, 1fr)" gap={3}>
            {(data?.headings || []).length > 0 ? (
                <>
                    {data.headings.map((item, ind) => (
                        <React.Fragment key={item._id || `heading-${ind}`}>
                            <GridItem colSpan={{ base: 12 }}>
                                {ind !== 0 && <HSeparator />}
                                <Heading as="h1" size="md" mt="10px">
                                    {ind + 1}. {item?.heading}
                                </Heading>
                            </GridItem>
                            {fields
                                .filter((itm) => itm?.belongsTo === item?._id)
                                .map((field) => renderFieldRow(field))}
                        </React.Fragment>
                    ))}
                    {fields.filter((itm) => !itm?.belongsTo).map((field) => renderFieldRow(field))}
                </>
            ) : (
                fields.filter((itm) => !itm?.belongsTo).map((field) => renderFieldRow(field))
            )}
        </Grid>
    );
};

export default CustomForm;
